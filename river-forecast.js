(() => {
  "use strict";

  const source = "https://flood-api.open-meteo.com/v1/flood";
  const unit = "m³/s";
  const validFlow = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

  function forecastDates(time) {
    return [0, 1, 2].map((day) => new Date(time + day * 86400000).toISOString().slice(0, 10));
  }

  function sameCell(a, b) {
    return ["latitude", "longitude"].every((key) =>
      Number.isFinite(a?.[key]) && Number.isFinite(b?.[key]) && Math.abs(a[key] - b[key]) <= 0.00001);
  }

  function parseForecast(item, expectedCell, history, dates) {
    const returnedCell = { latitude: item?.latitude, longitude: item?.longitude };
    const historicalCell = { latitude: history?.model_latitude, longitude: history?.model_longitude };
    const daily = dates.map((date) => ({ date, value: null }));
    const result = { status: "incomplete", peak: null, daily, returnedCell, unit };
    const fail = (error) => ({ ...result, error });
    if (item?.error) return fail(item.reason || "API rejected forecast");
    if (!sameCell(returnedCell, expectedCell)) return fail("Returned grid cell differs from requested cell.");
    if (item.daily_units?.river_discharge !== unit || item.utc_offset_seconds !== 0) {
      return fail("Unexpected forecast units or time zone.");
    }
    const times = item.daily?.time;
    const flows = item.daily?.river_discharge;
    if (!Array.isArray(times) || !Array.isArray(flows) || times.length !== flows.length ||
        new Set(times).size !== times.length || times.some((date) => !dates.includes(date))) {
      return fail("Unexpected or duplicate forecast dates.");
    }
    const values = new Map(times.map((date, index) => [date, flows[index]]));
    for (const day of daily) {
      const value = values.get(day.date);
      if (validFlow(value)) day.value = value;
    }
    if (!sameCell(returnedCell, historicalCell)) return fail("Forecast cell could not be matched to the historical cell.");
    if (daily.some((day) => day.value === null)) return fail("One or more daily discharge values are missing or invalid.");
    return { ...result, status: "fresh", peak: Math.max(...daily.map((day) => day.value)) };
  }

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("HTTP " + response.status + " from " + url);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function refresh(towns, historical, now = Date.now) {
    const dates = forecastDates(now());
    const params = new URLSearchParams({
      latitude: towns.map((town) => town.model_grid_coordinates.latitude).join(","),
      longitude: towns.map((town) => town.model_grid_coordinates.longitude).join(","),
      models: "forecast_v4", daily: "river_discharge", forecast_days: "3",
      timezone: "GMT", cell_selection: "nearest",
    });
    try {
      const response = await fetchJson(source + "?" + params);
      if (!Array.isArray(response) || response.length !== towns.length) {
        throw new Error(response?.reason || "Unexpected number of forecast locations.");
      }
      const time = now();
      const retrievedAt = new Date(time).toISOString();
      const currentDates = forecastDates(time);
      const baselines = new Map((historical?.towns ?? []).map((entry) => [entry.town, entry]));
      return {
        source, retrievedAt, dates: currentDates,
        towns: Object.fromEntries(towns.map((town, index) => [
          town.town, parseForecast(response[index], town.model_grid_coordinates,
            baselines.get(town.town), currentDates),
        ])),
      };
    } catch (error) {
      return { source, dates, retrievedAt: null, towns: {}, error: error.message || "River forecast unavailable." };
    }
  }

  const api = { source, forecastDates, parseForecast, fetchJson, refresh };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.RiverWatchRiverForecast = api;
})();
