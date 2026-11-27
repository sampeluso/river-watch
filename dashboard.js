(() => {
  "use strict";

  const palette = { normal: "#23734e", standby: "#a26110", barriers: "#b23b43", review: "#657587" };
  const teal = "#087f83";
  const navy = "#25466a";
  const formatValue = (value) => Number.isFinite(value) ? new Intl.NumberFormat("en-IE", {
    maximumFractionDigits: 2,
  }).format(value) : "Unavailable";
  const finite = (value) => Number.isFinite(value) ? value : null;

  function markerTone(row) {
    if (row?.status !== "recommendation") return "review";
    const tone = row.action?.toLowerCase();
    return Object.hasOwn(palette, tone) ? tone : "review";
  }

  function calculateKpis({ towns = [], plan }) {
    const rows = plan?.rows ?? [];
    const known = rows.filter((row) => markerTone(row) !== "review");
    const sheetFresh = plan?.sources?.sheet?.freshness === "fresh";
    return {
      monitored: towns.length || rows.length || null,
      normal: known.length ? known.filter((row) => row.action === "Normal").length : null,
      standby: known.length ? known.filter((row) => row.action === "Standby").length : null,
      barriers: known.length ? known.filter((row) => row.afterWarning === "Barriers").length : null,
      crews: sheetFresh ? plan.crews.filter((crew) => rows.some((row) => row.town === crew.crew &&
        row.resourcesReady && /^(yes|true|1)$/i.test(row.resources?.crew_based_here ?? ""))).length : null,
      constraints: sheetFresh ? rows.filter((row) => row.areaManager ||
        (row.resourcesReady && ["barrier_sets", "pumps", "sandbags", "staff_on_call"]
          .some((key) => row.resources?.[key] === 0)) ||
        (row.town === "Mallow" && plan.restricted)).length : null,
    };
  }

  function mapData({ towns = [], plan }) {
    const rows = new Map((plan?.rows ?? []).map((row) => [row.town, row]));
    return towns.flatMap((town) => {
      const point = town.requested_coordinates;
      if (!Number.isFinite(point?.latitude) || !Number.isFinite(point?.longitude)) return [];
      const row = rows.get(town.town);
      return [{ name: town.town, river: town.river, position: [point.latitude, point.longitude],
        tone: markerTone(row), row }];
    });
  }

  function chartData({ historical, winter, plan }, townName) {
    const totals = (winter?.towns ?? []).map((row) => ({ town: row.town, total: finite(row.total_events) }))
      .sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || a.town.localeCompare(b.town));
    const ranking = winter?.ranking?.status === "complete" ? winter.ranking : null;
    const leaders = (ranking?.towns ?? []).map((name) => {
      const row = winter.towns.find((item) => item.town === name);
      return { town: name, first: finite(row?.first_four_events), last: finite(row?.last_four_events) };
    });
    const thresholds = (historical?.towns ?? []).map((row) => ({
      town: row.town, p95: row.baseline_complete ? finite(row.p95_m3s) : null,
      p99: row.baseline_complete ? finite(row.p99_m3s) : null,
    }));
    const baseline = thresholds.find((row) => row.town === townName);
    const forecast = plan?.rows.find((row) => row.town === townName)?.forecast;
    const stale = Boolean(plan?.sources?.forecasts?.stale);
    const dates = forecast?.daily ?? [];
    return { totals, leaders, thresholds, ranking, forecast: {
      status: stale ? "stale" : forecast?.status ?? "unavailable",
      labels: dates.map((day) => day.date),
      values: dates.map((day) => stale ? null : finite(day.value)),
      p95: dates.map(() => baseline?.p95 ?? null), p99: dates.map(() => baseline?.p99 ?? null),
    } };
  }

  function start() {
    const get = (id) => document.getElementById(id);
    const links = [...document.querySelectorAll("[data-view]")];
    let snapshot = null;
    let view = null;
    let map = null;
    let tileFailed = false;
    const markers = new Map();
    const charts = new Map();
    const selector = get("historical-town");

    function list(container, items) {
      container.replaceChildren(...items.map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }));
    }

    function bindMarkers(items) {
      const status = get("map-status");
      if (!window.L) {
        status.textContent = "Interactive map unavailable. View the town details in Tonight’s Plan.";
        return;
      }
      if (!items.length) {
        status.textContent = snapshot ? "Town coordinates unavailable." : "Waiting for town coordinates…";
        return;
      }
      if (!map) {
        map = window.L.map("town-map").fitBounds(items.map((item) => item.position), { padding: [34, 34] });
        const tiles = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
        });
        tiles.on("tileerror", () => {
          tileFailed = true;
          status.textContent = "Some map tiles could not load. Town markers remain interactive.";
        });
        tiles.addTo(map);
      }

      const present = new Set(items.map(({ name }) => name));
      for (const [name, marker] of markers) {
        if (!present.has(name)) {
          marker.remove();
          markers.delete(name);
        }
      }
      for (const item of items) {
        const { name, river, row, position, tone } = item;
        const icon = window.L.divIcon({ className: "town-pin", html: '<span style="background:' +
          palette[tone] + '"></span>', iconSize: [19, 19], iconAnchor: [9, 9] });
        const popup = document.createElement("div");
        const heading = document.createElement("h4");
        heading.textContent = name + " · " + river;
        popup.append(heading);
        const line = (value) => {
          const p = document.createElement("p");
          p.textContent = value;
          popup.append(p);
        };
        line("Forecast peak: " + formatValue(row?.livePeak) + " m³/s" +
          (snapshot.plan.sources.forecasts?.stale ? " · stale" : ""));
        line("P95: " + formatValue(row?.p95) + " · P99: " + formatValue(row?.p99) + " m³/s");
        line("Warnings: " + (snapshot.plan.sources.weather?.freshness === "stale" ? "(stale) " : "") + (row?.warnings?.map((w) => w.level + " " + (w.type ?? "")).join(", ") ||
          (snapshot.plan.sources.weather?.freshness === "fresh" ? "None in the next 48 hours" : "Unavailable")));
        line("Recommended action: " + (tone === "review" ? "Review needed" +
          (row?.action ? " · provisional " + row.action : "") : row.action));
        const resources = row?.resources;
        line(resources ? (row.resourcesReady ? "" : "Unconfirmed · ") +
          "Staff " + resources.staff_on_call + " · Pumps " + resources.pumps +
          " · Sandbags " + resources.sandbags + " · Barrier sets " + resources.barrier_sets
          : "Resources unavailable");
        const existing = markers.get(name);
        if (existing) existing.setLatLng(position).setIcon(icon).setPopupContent(popup);
        else markers.set(name, window.L.marker(position, { icon, title: name, alt: name })
          .bindPopup(popup).addTo(map));
      }
      if (!tileFailed) status.textContent = "";
      map.invalidateSize({ pan: false });
    }

    function renderConnections() {
      const plan = snapshot?.plan;
      if (!plan) return;
      const sheet = window.RiverWatchTeamData?.getSnapshot() ?? plan.sources.sheet;
      const weather = window.RiverWatchWeatherWarnings?.getSnapshot() ?? plan.sources.weather;
      const forecast = plan.sources.forecasts;
      const forecastState = forecast.stale ? "Stale" : !forecast.retrievedAt ? "Unavailable"
        : plan.rows.every((row) => row.forecast?.status === "fresh") ? "Connected" : "Incomplete";
      const label = (freshness) => ({ fresh: "Connected", stale: "Stale" }[freshness] ?? "Unavailable");
      const sources = [
        ["Open-Meteo", "https://open-meteo.com/en/docs/flood-api", forecastState, forecast.retrievedAt],
        ["Google Sheets", "#team-resources", label(sheet.freshness), sheet.retrievedAt],
        ["Met Éireann", "https://www.met.ie/Open_Data/json/warning_IRELAND.json", label(weather.freshness), weather.retrievedAt],
      ];
      get("overview-sources").replaceChildren(...sources.map(([name, url, state, retrievedAt]) => {
        const item = document.createElement("li");
        const source = document.createElement("a");
        source.href = url;
        source.textContent = name;
        const status = document.createElement("span");
        status.className = "connection-badge " + (state === "Connected" ? "is-connected" : "");
        status.textContent = state;
        const time = document.createElement("time");
        if (retrievedAt) time.dateTime = retrievedAt;
        time.textContent = retrievedAt ? new Date(retrievedAt).toLocaleString("en-IE", {
          dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Dublin",
        }) : "No successful retrieval";
        item.append(source, status, time);
        return item;
      }));
    }

    function renderOverview() {
      if (!snapshot) return;
      const kpis = calculateKpis(snapshot);
      for (const [key, value] of Object.entries(kpis)) get("kpi-" + key).textContent = value ?? "—";
      const reviews = snapshot.plan.rows.filter((row) => markerTone(row) === "review").length;
      get("overview-status").textContent = reviews
        ? reviews + " towns have incomplete or provisional recommendations. KPI level counts exclude them."
        : "Current plan available. Review recommendations with the Duty Officer.";
      renderConnections();
      bindMarkers(mapData(snapshot));
    }

    function draw(id, labels, datasets, horizontal = false, integers = false) {
      const data = get("data-" + id);
      list(data, labels.map((label, index) => label + " · " +
        datasets.map((set) => set.label + ": " + formatValue(set.data[index])).join(" · ")));
      if (!window.Chart) {
        get("chart-" + id).parentElement.hidden = true;
        data.parentElement.open = true;
        return;
      }
      const axis = horizontal ? "x" : "y";
      const type = id === "forecast" ? "line" : "bar";
      const previous = charts.get(id);
      if (previous) {
        previous.data = { labels, datasets };
        previous.update("none");
      } else {
        charts.set(id, new window.Chart(get("chart-" + id), {
          type, data: { labels, datasets },
          options: { responsive: true, maintainAspectRatio: false, animation: false,
            indexAxis: horizontal ? "y" : "x",
            scales: { [axis]: { beginAtZero: true, ...(integers ? { ticks: { precision: 0 } } : {}) } },
            plugins: { legend: { display: datasets.length > 1, position: "bottom" } },
          },
        }));
      }
    }

    function series(label, data, color) {
      return { label, data, backgroundColor: color, borderColor: color, borderRadius: 4 };
    }

    function drawForecast(data) {
      get("historical-forecast-status").textContent = ({
        fresh: "Current three-day forecast · GMT · m³/s",
        incomplete: "Incomplete forecast · missing days remain blank · m³/s",
        stale: "Forecast stale. Refresh live data to compare · m³/s",
        unavailable: "Forecast unavailable · m³/s",
      })[data.status];
      draw("forecast", data.labels, [
        series("Forecast", data.values, teal), series("P95", data.p95, "#a26110"),
        series("P99", data.p99, "#b23b43"),
      ]);
    }

    let historicalRendered = false;
    function renderHistorical() {
      if (!snapshot) return;
      if (!selector.options.length) {
        for (const { town } of snapshot.towns) {
          const option = document.createElement("option");
          option.value = option.textContent = town;
          selector.append(option);
        }
      }
      const data = chartData(snapshot, selector.value);
      if (!historicalRendered) {
        historicalRendered = Boolean(snapshot.historical && snapshot.winter);
        get("historical-leaders").textContent = data.ranking
          ? data.ranking.towns.join(", ") + " · " + data.ranking.most_events + " events each (joint leaders shown)."
          : "A complete nine-winter ranking is unavailable.";
        draw("events", data.totals.map((row) => row.town),
          [series("Events", data.totals.map((row) => row.total), teal)], true, true);
        draw("winters", data.leaders.map((row) => row.town), [
          series("First four", data.leaders.map((row) => row.first), navy),
          series("Last four", data.leaders.map((row) => row.last), teal),
        ], false, true);
        draw("thresholds", data.thresholds.map((row) => row.town), [
          series("P95", data.thresholds.map((row) => row.p95), teal),
          series("P99", data.thresholds.map((row) => row.p99), navy),
        ], true);
      }
      drawForecast(data.forecast);
    }

    function showView(focus = false) {
      const target = location.hash.slice(1);
      const active = links.find((link) => link.dataset.view === target);
      view = active?.dataset.view ?? "overview";
      for (const link of links) {
        get(link.dataset.view).hidden = link.dataset.view !== view;
        if (link.dataset.view === view) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
      if (focus && target !== "main-content") get("main-content").focus();
      if (view === "overview") renderOverview();
      if (view === "historical-analysis") renderHistorical();
    }

    selector.addEventListener("change", () => { if (snapshot) drawForecast(chartData(snapshot, selector.value).forecast); });
    window.addEventListener("hashchange", () => showView(true));
    window.addEventListener("riverwatch:plan", (event) => {
      snapshot = event.detail;
      historicalRendered = false;
      if (view === "overview") renderOverview();
      if (view === "historical-analysis") renderHistorical();
    });
    for (const event of ["riverwatch:weatherwarnings", "riverwatch:teamdata"]) {
      window.addEventListener(event, () => { if (view === "overview") renderConnections(); });
    }
    get("overview-refresh").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      get("overview-status").textContent = "Refreshing live data…";
      try { await window.RiverWatchPlan.refreshAndCalculate(); }
      catch { get("overview-status").textContent = "Refresh failed. Review the source status and try again."; }
      finally { button.disabled = false; }
    });
    showView();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { calculateKpis, markerTone, mapData, chartData };
  } else start();
})();
