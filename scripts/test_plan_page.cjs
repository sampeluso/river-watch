const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("page refreshes all sources and renders plan, Rule 8 and officer records", async () => {
  const scripts = [...read("index.html").matchAll(/<script src="\.\/([^"]+)" defer><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ["app.js", "weather-warnings.js", "river-forecast.js", "flood-rules.js", "plan-ui.js", "ai-assistant.js", "dashboard.js"]);
  const handlers = {};
  const nodes = new Map();
  const officerData = new Map([["town", "Clonmel"], ["decision", "Standby"], ["reason", "Exercise"]]);
  const memory = new Map();
  function element() {
    return { textContent: "", hidden: true, children: [], elements: { reason: { value: "" } },
      replaceChildren(...children) { this.children = children; },
      append(...children) { this.children.push(...children); },
      addEventListener(name, fn) { this[name] = fn; } };
  }
  const document = {
    createElement: element,
    querySelector(id) {
      if (!id.startsWith("#")) return null;
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    },
  };
  const towns = JSON.parse(read("data/towns.json"));
  const header = "town,county,river,crew_based_here,barrier_sets,pumps,sandbags,staff_on_call,flow_override_m3s,warning_override,notes";
  const csv = [header, ...towns.map((t) => [t.town, t.county, t.river, "no", 1, 1, 1, 1, "", "", "Normal service"].join(","))].join("\n");
  const days = [0, 1, 2].map((day) => new Date(Date.now() + day * 86400000).toISOString().slice(0, 10));
  const forecast = towns.map((t) => ({ ...t.model_grid_coordinates, utc_offset_seconds: 0,
    daily_units: { river_discharge: "m³/s" }, daily: { time: days, river_discharge: [1, 2, 3] } }));
  const hits = [];
  const context = vm.createContext({
    document, URLSearchParams, setTimeout: (callback, delay) => delay === 300000
      ? undefined : setTimeout(callback, delay),
    clearTimeout, setInterval() {}, AbortController, structuredClone,
    localStorage: { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) },
    CustomEvent: class { constructor(type, data) { this.type = type; this.detail = data.detail; } },
    FormData: class { get(key) { return officerData.get(key); } },
    window: { addEventListener: (name, fn) => handlers[name] = fn,
      dispatchEvent: (event) => handlers[event.type]?.(event) },
    fetch: async (url) => {
      hits.push(url);
      if (url.includes("docs.google.com")) return { ok: true, text: async () => csv };
      if (url.includes("met.ie")) return { ok: true, json: async () => [] };
      if (url.includes("open-meteo.com")) return { ok: true, json: async () => forecast };
      return { ok: true, json: async () => JSON.parse(read(url)) };
    },
  });
  for (const script of scripts.slice(0, -2)) vm.runInContext(read(script), context, { filename: script });

  const plan = await context.window.RiverWatchPlan.refreshAndCalculate();
  assert.equal(plan.rows.length, 8);
  assert.equal(plan.incomplete, false);
  assert.equal(plan.winter.mostEvents, 11);
  assert.equal(plan.winter.leaders.map((row) => row.town).join(","), "Clonmel,Mallow,Ennis");
  assert.equal(nodes.get("#plan-rows").children.length, 8);
  assert.equal(nodes.get("#team-rows").children.length, 8);
  assert.equal(nodes.get("#weather-rows").children.length, 8);
  assert.equal(nodes.get("#plan-crews").children.length, 3);
  assert.ok(nodes.get("#plan-sources").textContent.includes("GMT, m³/s"));
  assert.equal(hits.filter((url) => url.includes("docs.google.com")).length, 1);
  assert.equal(hits.filter((url) => url.includes("www.met.ie")).length, 1);
  assert.equal(context.window.RiverWatchPlan.whatIf("Clonmel", 150).rows[0].livePeak, 3);
  nodes.get("#officer-decision").submit({ preventDefault() {} });
  assert.match(nodes.get("#officer-history").children[0].textContent, /Clonmel · Standby · Exercise/);
  assert.equal(JSON.parse([...memory.values()][0])[0].reason, "Exercise");
});
