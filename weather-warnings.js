(() => {
  "use strict";

  const SOURCE = "https://www.met.ie/Open_Data/json/warning_IRELAND.json";
  const LEVELS = ["Red", "Orange", "Yellow"];
  const NATIONWIDE = ["IRELAND", "ALL IRELAND", "NATIONWIDE"];
  const COUNTIES = {
    EI01: "Carlow", EI02: "Cavan", EI03: "Clare", EI04: "Cork", EI06: "Donegal",
    EI07: "Dublin", EI10: "Galway", EI11: "Kerry", EI12: "Kildare", EI13: "Kilkenny",
    EI14: "Leitrim", EI15: "Laois", EI16: "Limerick", EI18: "Longford", EI19: "Louth",
    EI20: "Mayo", EI21: "Meath", EI22: "Monaghan", EI23: "Offaly", EI24: "Roscommon",
    EI25: "Sligo", EI26: "Tipperary", EI27: "Waterford", EI29: "Westmeath",
    EI30: "Wexford", EI31: "Wicklow",
  };
  const TOWNS = {
    Clonmel: ["Tipperary"], Fermoy: ["Cork"], Mallow: ["Cork"], Bandon: ["Cork"],
    Enniscorthy: ["Wexford"], Ennis: ["Clare"], Athlone: ["Westmeath", "Roscommon"],
    "Carrick-on-Shannon": ["Leitrim", "Roscommon"],
  };

  function validityTime(value) {
    if (typeof value !== "string" || !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return NaN;
    return Date.parse(value);
  }

  function parseFeed(payload, retrievedAt) {
    if (!Array.isArray(payload)) throw new Error("Unexpected Met Éireann warning feed format.");

    return payload.flatMap((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new Error("Invalid Met Éireann warning record.");
      }
      const status = String(item.status || "").trim().toLowerCase();
      if (status === "advisory" || (!status && /^advisory$/i.test(item.type))) return [];
      if ((status && status !== "warning") || !Array.isArray(item.regions) ||
          !item.regions.length || item.regions.some((region) => typeof region !== "string")) {
        throw new Error("Unsupported Met Éireann warning status or area.");
      }

      const regions = item.regions.map((region) => region.trim().toUpperCase());
      const counties = new Set();
      for (const region of regions) {
        if (NATIONWIDE.includes(region) || /^EI8(?:0[5-9]|1\d|2[0-5])$/.test(region)) continue;
        const county = COUNTIES[region];
        if (!county) throw new Error("Unrecognised Met Éireann warning region.");
        counties.add(county);
      }
      const countyNames = Object.values(COUNTIES);
      const nationwide = regions.some((region) => NATIONWIDE.includes(region)) ||
        counties.size === countyNames.length;
      if (!nationwide && counties.size === 0) return [];

      const level = LEVELS.find((name) => name.toLowerCase() === String(item.level).trim().toLowerCase());
      const onset = validityTime(item.onset);
      const expiry = validityTime(item.expiry);
      if (!level || !Number.isFinite(onset) || !Number.isFinite(expiry) || expiry <= onset) {
        throw new Error("Invalid Met Éireann warning level or validity period.");
      }

      return [{
        id: item.capId ?? item.id ?? null,
        level,
        type: typeof item.type === "string" ? item.type : null,
        counties: nationwide ? countyNames : [...counties],
        nationwide,
        headline: typeof item.headline === "string" ? item.headline : null,
        description: typeof item.description === "string" ? item.description : null,
        validFrom: item.onset,
        validUntil: item.expiry,
        onset,
        expiry,
        source: "Met Éireann",
        sourceUrl: SOURCE,
        retrievedAt,
      }];
    });
  }

  function highestLevel(warnings) {
    return LEVELS.find((level) => warnings.some((warning) => warning.level === level)) ?? null;
  }

  function createStore(fetchFeed, now = Date.now) {
    let lastSuccess = null;
    let error = null;
    let pending = null;

    function getSnapshot() {
      const evaluatedAt = now();
      const freshness = !lastSuccess ? "unavailable"
        : error || evaluatedAt - lastSuccess.time >= 300000 ? "stale" : "fresh";
      const warnings = lastSuccess?.warnings ?? [];
      const towns = Object.fromEntries(Object.entries(TOWNS).map(([town, counties]) => {
        const applicable = warnings.filter((warning) => warning.expiry > evaluatedAt &&
          (warning.nationwide || warning.counties.some((county) => counties.includes(county))));
        const active = applicable.filter((warning) => warning.onset <= evaluatedAt);
        const future = applicable.filter((warning) => warning.onset > evaluatedAt);
        const observedLevel = highestLevel(active);
        return [town, {
          counties,
          status: freshness === "fresh" ? (observedLevel ? "active" : "none") : freshness,
          highestActiveLevel: freshness === "fresh" ? observedLevel : null,
          highestFutureLevel: freshness === "fresh" ? highestLevel(future) : null,
          active, future,
        }];
      }));
      return structuredClone({
        source: "Met Éireann", sourceUrl: SOURCE, retrievedAt: lastSuccess?.retrievedAt ?? null,
        freshness, error, towns,
      });
    }

    function refresh() {
      if (pending) return pending;
      pending = Promise.resolve().then(async () => {
        try {
          const payload = await fetchFeed();
          const time = now();
          const retrievedAt = new Date(time).toISOString();
          lastSuccess = { time, retrievedAt, warnings: parseFeed(payload, retrievedAt) };
          error = null;
        } catch (failure) {
          error = failure?.message || "The warning feed could not be retrieved.";
        } finally {
          pending = null;
        }
        return getSnapshot();
      });
      return pending;
    }

    return { getSnapshot, refresh };
  }

  async function fetchOfficialFeed(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Warning feed returned HTTP " + response.status + ".");
      return await response.json();
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Warning request timed out.");
      if (error instanceof TypeError) throw new Error("The browser could not reach the warning feed.");
      if (error instanceof SyntaxError) throw new Error("The warning feed did not contain valid JSON.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  function startPage() {
    const button = document.querySelector("#refresh-weather-warnings");
    if (!button) return;
    const status = document.querySelector("#weather-status");
    const time = document.querySelector("#weather-last-retrieved");
    const table = document.querySelector("#weather-rows");
    const relay = document.querySelector('meta[name="river-watch-warning-relay"]')?.content;
    const store = createStore(() => fetchOfficialFeed(relay || SOURCE));
    const formatTime = (value) => new Date(value).toLocaleString("en-IE", {
      dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Dublin",
    });

    function addDetails(cell, warnings) {
      for (const warning of warnings) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = warning.headline ?? [warning.level, warning.type].filter(Boolean).join(" ");
        const period = document.createElement("p");
        const area = warning.nationwide ? "Nationwide" : warning.counties.join(", ");
        period.textContent = [warning.level, warning.type, area].filter(Boolean).join(" · ") + " · " +
          formatTime(warning.validFrom) + " – " + formatTime(warning.validUntil) + " (Ireland time)";
        details.append(summary, period);
        if (warning.description !== null) {
          const description = document.createElement("p");
          description.textContent = warning.description;
          details.append(description);
        }
        cell.append(details);
      }
    }

    let lastRender = "";
    function render() {
      const snapshot = store.getSnapshot();
      const currentRender = JSON.stringify(snapshot);
      if (lastRender === currentRender) return;
      lastRender = currentRender;
      if (snapshot.retrievedAt) time.dateTime = snapshot.retrievedAt;
      time.textContent = snapshot.retrievedAt ? formatTime(snapshot.retrievedAt) + " (Ireland time)" : "Never";
      status.textContent = {
        fresh: "Connected to Met Éireann.",
        unavailable: "Warning data unavailable.",
        stale: "Stale warning data. Showing last retrieved warnings within their listed validity periods.",
      }[snapshot.freshness] + (snapshot.error ? " " + snapshot.error : "");

      const rows = Object.entries(snapshot.towns).map(([name, result]) => {
        const row = document.createElement("tr");
        const town = document.createElement("th");
        const counties = document.createElement("td");
        const active = document.createElement("td");
        const future = document.createElement("td");
        town.scope = "row";
        town.textContent = name;
        counties.textContent = result.counties.join(", ");
        active.textContent = {
          unavailable: "Warning data unavailable",
          stale: "Stale warning data",
          none: "No applicable active warning",
          active: "Active " + result.highestActiveLevel,
        }[result.status];
        future.textContent = result.future.length ? result.future.length + " upcoming"
          : snapshot.freshness === "fresh" ? "None" : "Unknown";
        addDetails(active, result.active);
        addDetails(future, result.future);
        row.append(town, counties, active, future);
        return row;
      });
      table.replaceChildren(...rows);
      window.dispatchEvent(new CustomEvent("riverwatch:weatherwarnings", { detail: snapshot }));
    }

    async function refresh() {
      button.disabled = true;
      try {
        const snapshot = await store.refresh();
        render();
        return snapshot;
      } finally {
        button.disabled = false;
      }
    }

    window.RiverWatchWeatherWarnings = { getSnapshot: store.getSnapshot, refresh };
    button.addEventListener("click", refresh);
    render();
    refresh();
    setInterval(refresh, 60000);
    setInterval(render, 15000);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { createStore, parseFeed, fetchOfficialFeed };
  }
  if (typeof document !== "undefined") startPage();
})();
