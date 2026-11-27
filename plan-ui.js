(() => {
  "use strict";

  const forecastApi = window.RiverWatchRiverForecast;
  const rules = window.RiverWatchFloodRules;
  const weatherApi = window.RiverWatchWeatherWarnings;
  const button = document.querySelector("#refresh-all-data");
  const planStatus = document.querySelector("#plan-status");
  const body = document.querySelector("#plan-rows");
  const crews = document.querySelector("#plan-crews");
  const winter = document.querySelector("#plan-winter");
  const sources = document.querySelector("#plan-sources");
  const officerForm = document.querySelector("#officer-decision");
  const officerHistory = document.querySelector("#officer-history");
  const officerStatus = document.querySelector("#officer-status");
  const storageKey = "riverwatch:officer-decisions";
  const maxAge = 5 * 60 * 1000;
  let inputs = null;
  let pending = null;
  let lastRendered = "";
  let officerRecords = [];

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(saved)) officerRecords = saved;
  } catch {
    // The form can still keep decisions in memory if browser storage is unavailable.
  }

  function formattedFlow(value) {
    return Number.isFinite(value) ? value.toFixed(2) : "—";
  }

  function formatTime(value) {
    if (!value) return "Unavailable";
    return new Date(value).toLocaleString("en-IE", {
      dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/Dublin",
    });
  }

  function stale(retrievedAt, now) {
    const retrieved = Date.parse(retrievedAt);
    return !Number.isFinite(retrieved) || now - retrieved >= maxAge;
  }

  function currentInputs() {
    if (!inputs) throw new Error("Refresh the live sources before calculating a plan.");
    const now = Date.now();
    const latestWeather = weatherApi?.getSnapshot() ?? inputs.weather;
    return {
      ...inputs, now, weather: latestWeather,
      sheet: inputs.sheet.freshness === "fresh" && stale(inputs.sheet.retrievedAt, now)
        ? { ...inputs.sheet, freshness: "stale" } : inputs.sheet,
      forecast: { ...inputs.forecast, stale: Boolean(inputs.forecast.retrievedAt &&
        (stale(inputs.forecast.retrievedAt, now) || inputs.forecast.dates[0] !== forecastApi.forecastDates(now)[0])) },
    };
  }

  function textCell(row, value, header = false) {
    const cell = document.createElement(header ? "th" : "td");
    if (header) cell.scope = "row";
    cell.textContent = value;
    row.append(cell);
    return cell;
  }

  function listText(container, entries) {
    container.replaceChildren(...entries.map((text) => {
      const line = document.createElement("li");
      line.textContent = text;
      return line;
    }));
  }

  function renderRow(result, input) {
    const row = document.createElement("tr");
    textCell(row, result.town + "\n" + (result.river ?? "River unavailable"), true);
    const forecast = result.forecast;
    const daily = forecast?.daily ?? input.forecast.dates.map((date) => ({ date, value: null }));
    const dailyText = daily.map((day) => day.date + " · " + formattedFlow(day.value)).join("\n");
    const forecastState = input.forecast.stale ? " · stale" : forecast?.status === "fresh" ? "" : " · incomplete or unavailable";
    const flow = textCell(row, "Peak " + formattedFlow(result.livePeak) + " m³/s" + forecastState +
      "\nEffective " + formattedFlow(result.effectivePeak) + " m³/s\nP95 / P99 " +
      formattedFlow(result.p95) + " / " + formattedFlow(result.p99));
    addDetails(flow, "Daily forecast (GMT)", dailyText);
    textCell(row, result.warnings.length
      ? (input.weather?.freshness === "fresh" ? "" : "Last retrieved · stale\n") +
        result.warnings.map((warning) => (warning.onset > input.now ? "Future " : "Active ") +
          warning.level + " " + (warning.type ?? "") + (warning.headline ? " · " + warning.headline : "")).join("\n")
      : input.weather?.freshness === "fresh" && input.weather.towns?.[result.town]
        ? "No applicable warning in the next 48 hours" : "Warning data unavailable or stale");
    const action = textCell(row, "");
    const badge = document.createElement("span");
    badge.textContent = (result.status === "provisional" ? "Provisional · " : "") +
      (result.action ?? "Incomplete · Duty Officer review");
    badge.className = "plan-action plan-" + (result.status === "recommendation"
      ? result.action.toLowerCase() : "review");
    action.append(badge);
    const levels = document.createElement("p");
    levels.textContent = "Initial: " + (result.initial ?? "Incomplete") +
      "\nAfter warnings: " + (result.afterWarning ?? "Incomplete");
    action.append(levels);
    if (result.areaManager) addDetails(action, "Area Manager escalation", "Flag to Area Manager");
    const res = result.resources;
    const resources = textCell(row, (result.crew ? result.crew + " crew" : "No crew assigned") + "\n" +
      (res ? (result.resourcesReady ? "" : "Unconfirmed · ") +
      "Staff " + res.staff_on_call + " · Pumps " + res.pumps + "\nSandbags " +
      res.sandbags + " · Barrier sets " + res.barrier_sets : "Resources unavailable"));
    if (res?.notes) addDetails(resources, "Operational notes", res.notes);
    const decision = textCell(row, "Rules " + result.rules.join(", ") +
      (result.rehearsal.length ? "\nRehearsal: " + result.rehearsal.join("; ") : "") +
      (result.areaManager ? "\nFlag to Area Manager" : ""));
    addDetails(decision, "Reason and data quality", [...result.issues, ...result.reasons].join("\n"));
    return row;
  }

  function addDetails(cell, label, text) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const body = document.createElement("p");
    summary.textContent = label;
    body.textContent = text;
    details.append(summary, body);
    cell.append(details);
  }


  function render() {
    if (!inputs) return;
    const input = currentInputs();
    const plan = rules.calculatePlan(input);
    const renderKey = JSON.stringify([plan.rows, plan.winter, plan.crews, input.errors,
      input.forecast.stale, input.sheet.freshness, input.weather?.freshness]);
    if (lastRendered === renderKey && !pending) return;
    lastRendered = renderKey;
    planStatus.textContent = (plan.incomplete
      ? "Plan incomplete or provisional. Resolve the listed data issues before acting."
      : "Plan calculated. All model cells remain provisional.") +
      (input.errors.length ? " " + input.errors.join(" ") : "");
    sources.textContent = "Open-Meteo Flood API (forecast_v4, GMT, m³/s), retrieved " +
      formatTime(input.forecast.retrievedAt) + ". Google Sheets, retrieved " + formatTime(input.sheet.retrievedAt) +
      ". Met Éireann, retrieved " + formatTime(input.weather?.retrievedAt) + ". Times shown in Ireland time.";
    body.replaceChildren(...plan.rows.map((row) => renderRow(row, input)));
    listText(crews, plan.crews.map((crew) => crew.crew + " crew · " + crew.assignedTowns.length +
      "/" + crew.capacity + " places · " + (crew.assignedTowns.join(", ") || "No towns assigned") +
      " · covers " + crew.eligibleTowns.join(", ") +
      (crew.crew === "Mallow" && plan.restricted ? " (van restriction from Sheet notes)" : "") +
      (input.sheet.freshness !== "fresh" ? " · restrictions unconfirmed" : "")));
    listText(winter, plan.winter ? [
      plan.winter.leaders.map((row) => row.town).join(", ") +
        (plan.winter.leaders.length > 1 ? " jointly lead with " : " leads with ") +
        plan.winter.mostEvents + (plan.winter.leaders.length > 1 ? " events each." : " events."),
      ...plan.winter.leaders.map((row) => row.town + " · first four: " + row.firstFour +
        "; last four: " + row.lastFour + (row.lastFourHadMore ? " (more in the last four)." :
          row.lastFour === row.firstFour ? " (the same)." : " (fewer in the last four).")),
    ] : ["Nine-winter ranking unavailable."]);
    window.dispatchEvent(new CustomEvent("riverwatch:plan", {
      detail: { plan, towns: input.towns, historical: input.historical, winter: input.winter },
    }));
  }

  async function trySource(label, call, fallback, errors) {
    try {
      return await call();
    } catch (error) {
      errors.push(label + " unavailable: " + error.message);
      return fallback;
    }
  }

  function refreshAndCalculate() {
    if (pending) return pending;
    button.disabled = true;
    planStatus.textContent = "Refreshing live sources and calculating…";
    pending = (async () => {
      const errors = [];
      const townFile = trySource("Town coordinates", () => forecastApi.fetchJson("./data/towns.json"), [], errors);
      const historyFile = trySource("Historical thresholds",
        () => forecastApi.fetchJson("./data/historical_summary.json"), null, errors);
      const winterFile = trySource("Winter results", () => forecastApi.fetchJson("./data/winter_events.json"), null, errors);
      const sheetLive = trySource("Google Sheets", () => window.RiverWatchTeamData.refresh(),
        { freshness: "unavailable", rows: [] }, errors);
      const warningLive = trySource("Met Éireann", () => weatherApi.refresh(), null, errors);
      const forecastLive = trySource("River forecast", async () => {
        const [towns, history] = await Promise.all([townFile, historyFile]);
        if (!Array.isArray(towns) || towns.length !== 8) throw new Error("Eight town definitions are required.");
        return forecastApi.refresh(towns, history);
      }, null, errors);
      const [towns, historical, winter, sheet, weather, forecast] =
        await Promise.all([townFile, historyFile, winterFile, sheetLive, warningLive, forecastLive]);
      if (forecast?.error) errors.push("River forecast unavailable: " + forecast.error);
      if (sheet.error) errors.push("Google Sheets: " + sheet.error);
      inputs = { towns, historical, winter, sheet, weather, errors,
        forecast: forecast ?? { dates: forecastApi.forecastDates(Date.now()), towns: {} } };
      render();
      return rules.calculatePlan(currentInputs());
    })().finally(() => {
      pending = null;
      button.disabled = false;
    });
    return pending;
  }

  function renderOfficerRecords() {
    listText(officerHistory, officerRecords.slice(-12).reverse().map((entry) =>
      formatTime(entry.recordedAt) + " · " + entry.town + " · " + entry.decision + " · " + entry.reason));
  }

  officerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(officerForm);
    const reason = data.get("reason").trim();
    if (!reason) {
      officerStatus.textContent = "Enter a reason for the decision.";
      return;
    }
    officerRecords.push({ town: data.get("town"), decision: data.get("decision"), reason,
      recordedAt: new Date().toISOString() });
    try {
      localStorage.setItem(storageKey, JSON.stringify(officerRecords));
      officerStatus.textContent = "Decision recorded on this browser.";
    } catch {
      officerStatus.textContent = "Decision recorded for this page session. Browser storage is unavailable.";
    }
    officerForm.elements.reason.value = "";
    renderOfficerRecords();
  });

  window.RiverWatchPlan = {
    refreshAndCalculate,
    getPlan: () => rules.calculatePlan(currentInputs()),
    whatIf: (town, flow) => rules.whatIf(currentInputs(), town, flow),
    scenario: (changes) => rules.scenario(currentInputs(), changes),
    scenarioRunner() {
      const snapshot = structuredClone(currentInputs());
      return (changes) => rules.scenario(snapshot, changes);
    },
  };
  button.addEventListener("click", refreshAndCalculate);
  window.addEventListener("riverwatch:weatherwarnings", () => {
    if (!pending) render();
  });
  setInterval(() => { if (!pending) render(); }, 15000);
  renderOfficerRecords();
  refreshAndCalculate();
})();
