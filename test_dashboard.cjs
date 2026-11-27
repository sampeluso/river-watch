const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateKpis, mapData, chartData } = require("../dashboard.js");
const { appendMarkdown, allowsSessionKey } = require("../ai-assistant.js");
const towns = require("../data/towns.json");
const historical = require("../data/historical_summary.json");
const winter = require("../data/winter_events.json");

function samplePlan() {
  return { restricted: true, sources: { sheet: { freshness: "fresh" }, forecasts: { stale: false } },
    crews: [{ crew: "Clonmel" }, { crew: "Mallow" }, { crew: "Athlone" }],
    rows: [
      { town: "Clonmel", action: "Normal", status: "recommendation", resourcesReady: true,
        resources: { crew_based_here: "yes" },
        forecast: { status: "incomplete", daily: [{ date: "2026-11-27", value: 0 },
          { date: "2026-11-28", value: null }] } },
      { town: "Mallow", action: "Standby", afterWarning: "Barriers", status: "recommendation",
        resourcesReady: true, resources: { crew_based_here: "yes" }, areaManager: true },
      { town: "Athlone", action: "Normal", status: "provisional" },
      { town: "Fermoy", action: "Barriers", afterWarning: "Barriers", status: "recommendation" },
    ],
  };
}

test("KPIs derive from current recommendations, live crew bases and resource constraints", () => {
  const plan = samplePlan();
  assert.deepEqual(calculateKpis({ towns, plan }),
    { monitored: 8, normal: 1, standby: 1, barriers: 2, crews: 2, constraints: 1 });
  plan.rows[0].resources.barrier_sets = 0;
  assert.equal(calculateKpis({ towns, plan }).constraints, 2);
  plan.rows[0].action = "Standby";
  plan.sources.sheet.freshness = "stale";
  assert.deepEqual(calculateKpis({ towns, plan }),
    { monitored: 8, normal: 0, standby: 2, barriers: 2, crews: null, constraints: null });
  assert.equal(calculateKpis({ towns }).normal, null);
});

test("map uses original coordinates and updates colour without treating unknown as Normal", () => {
  const plan = samplePlan();
  const first = mapData({ towns, plan });
  const clonmel = first.find((item) => item.name === "Clonmel");
  const point = towns.find((item) => item.town === "Clonmel").requested_coordinates;
  assert.equal(first.length, 8);
  assert.deepEqual(clonmel.position, [point.latitude, point.longitude]);
  assert.equal(clonmel.tone, "normal");
  assert.equal(first.find((item) => item.name === "Athlone").tone, "review");
  assert.equal(first.find((item) => item.name === "Bandon").tone, "review");
  plan.rows[0].action = "Barriers";
  assert.equal(mapData({ towns, plan }).find((item) => item.name === "Clonmel").tone, "barriers");
  plan.rows[0].status = "incomplete";
  assert.equal(mapData({ towns, plan }).find((item) => item.name === "Clonmel").tone, "review");
});

test("historical charts use saved ranking, tied leaders, thresholds and forecast gaps", () => {
  const plan = samplePlan();
  const data = chartData({ historical, winter, plan }, "Clonmel");
  assert.equal(data.totals.length, 8);
  assert.equal(data.ranking.most_events, 11);
  assert.deepEqual(data.leaders, [
    { town: "Clonmel", first: 2, last: 6 }, { town: "Mallow", first: 2, last: 6 },
    { town: "Ennis", first: 6, last: 4 },
  ]);
  assert.equal(data.thresholds.length, 8);
  assert.deepEqual(data.forecast.values, [0, null]);
  assert.equal(data.forecast.p99[0], historical.towns.find((town) => town.town === "Clonmel").p99_m3s);
  plan.sources.forecasts.stale = true;
  const stale = chartData({ historical, winter, plan }, "Clonmel").forecast;
  assert.equal(stale.status, "stale");
  assert.deepEqual(stale.values, [null, null]);
});

test("safe Markdown renders headings, bold and lists without creating HTML or links", () => {
  const element = (tagName) => ({ tagName, children: [], append(...items) { this.children.push(...items); } });
  const doc = { createElement: element, createTextNode: (textContent) => ({ textContent }) };
  const root = element("div");
  appendMarkdown(root, "## Status\n**Standby** <img src=x onerror=alert(1)>\n- First\n- Second\n1. Third\n<script>alert(1)</script>\n[click](javascript:alert(1))", doc);
  assert.deepEqual(root.children.map((node) => node.tagName), ["h3", "p", "ul", "ol", "p", "p"]);
  assert.equal(root.children[1].children[0].tagName, "strong");
  assert.match(root.children[1].children[1].textContent, /<img/);
  assert.equal(root.children[2].children.length, 2);
  assert.match(root.children[4].children[0].textContent, /<script>/);
  assert.match(root.children[5].children[0].textContent, /javascript:/);
});

test("API key entry is allowed on the official HTTPS site and loopback", () => {
  for (const url of ["https://sampeluso.github.io/river-watch/", "https://sampeluso.github.io/river-watch",
    "http://localhost:8000", "http://127.0.0.1:8000", "http://[::1]:8000"]) {
    assert.equal(allowsSessionKey(new URL(url)), true);
  }
  for (const url of ["https://example.github.io/river-watch", "http://sampeluso.github.io/river-watch/",
    "https://sampeluso.github.io/river-watch-copy/", "https://localhost.example", "file:///index.html"]) {
    assert.equal(allowsSessionKey(new URL(url)), false);
  }
});

test("dashboard plan events update Leaflet markers and navigation renders Chart.js datasets", () => {
  const fs = require("node:fs");
  const vm = require("node:vm");
  const path = require("node:path");
  const handlers = new Map();
  const nodes = new Map();
  const markerInstances = [];
  const chartInstances = [];
  const ids = ["overview", "tonights-plan", "team-resources", "weather-warnings", "historical-analysis", "ai-assistant", "settings"];
  function element(id = "") {
    return {
      id, textContent: "", value: "", children: [], dataset: {}, attributes: {}, parentElement: {},
      append(...items) { this.children.push(...items); if (!this.value && items[0]?.value) this.value = items[0].value; },
      replaceChildren(...items) { this.children = items; },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
      addEventListener() {}, focus() {}, get options() { return this.children; },
    };
  }
  const links = ids.map((id) => ({ ...element(), dataset: { view: id } }));
  const document = { querySelectorAll: () => links, createElement: () => element(),
    getElementById(id) { if (!nodes.has(id)) nodes.set(id, element(id)); return nodes.get(id); } };
  const location = { hash: "" };
  const window = {
    addEventListener: (event, listener) => handlers.set(event, listener),
    L: {
      map: () => ({ fitBounds() { return this; }, invalidateSize() {} }),
      tileLayer: () => ({ on() {}, addTo() {} }),
      divIcon: (options) => options,
      marker(position, options) {
        const marker = { position, icon: options.icon, name: options.title,
          setLatLng(value) { this.position = value; return this; },
          setIcon(value) { this.icon = value; return this; },
          setPopupContent(content) { this.popup = content; return this; },
          bindPopup(content) { return this.setPopupContent(content); },
          addTo() { return this; }, remove() {} };
        markerInstances.push(marker);
        return marker;
      },
    },
    Chart: class { constructor(element, config) { this.id = element.id; this.data = config.data; chartInstances.push(this); } update() {} },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../dashboard.js"), "utf8"), { document, window, location });
  const plan = samplePlan();
  plan.sources.weather = { freshness: "unavailable" };
  for (const row of plan.rows) row.warnings = [];
  const update = () => handlers.get("riverwatch:plan")({ detail: { towns, historical, winter, plan } });
  update();
  const marker = markerInstances.find((item) => item.name === "Clonmel");
  assert.equal(markerInstances.length, 8);
  assert.match(marker.icon.html, /#23734e/);
  assert.match(marker.popup.children[0].textContent, /Clonmel/);
  plan.rows[0].status = "provisional";
  update();
  assert.equal(markerInstances.length, 8);
  assert.match(marker.icon.html, /#657587/);
  location.hash = "#historical-analysis";
  handlers.get("hashchange")();
  assert.equal(nodes.get("overview").hidden, true);
  assert.equal(nodes.get("historical-analysis").hidden, false);
  assert.equal(chartInstances.length, 4);
  assert.equal(chartInstances.find((item) => item.id === "chart-events").data.datasets[0].data[0], 11);
});
