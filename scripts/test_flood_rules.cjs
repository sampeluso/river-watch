const test = require("node:test");
const assert = require("node:assert/strict");
const { calculatePlan, whatIf, getWinterResult } = require("../flood-rules.js");
const { forecastDates, parseForecast, refresh } = require("../river-forecast.js");

const names = ["Clonmel", "Fermoy", "Mallow", "Bandon", "Enniscorthy", "Ennis",
  "Athlone", "Carrick-on-Shannon"];
const now = Date.parse("2026-11-27T12:00:00Z");
const hour = 3600000;
const row = (plan, town = "Clonmel") => plan.rows.find((item) => item.town === town);

function inputs(peaks = {}) {
  return {
    now,
    historical: { towns: names.map((town) =>
      ({ town, river: "Test river", baseline_complete: true, p95_m3s: 10, p99_m3s: 20 })) },
    sheet: { freshness: "fresh", rows: names.map((town) =>
      ({ town, notes: "", barrier_sets: 1, pumps: 1, sandbags: 1, staff_on_call: 1 })) },
    forecast: { towns: Object.fromEntries(names.map((town) =>
      [town, { status: "fresh", peak: peaks[town] ?? 5 }])) },
    weather: { freshness: "fresh", towns: Object.fromEntries(names.map((town) =>
      [town, { active: [], future: [] }])) },
  };
}

function warning(level, type, start = -1, end = 2) {
  return { level, type, onset: now + start * hour, expiry: now + end * hour };
}

test("thresholds include exact P95 and P99", () => {
  for (const [peak, expected] of [[9.99, "Normal"], [10, "Standby"], [20, "Barriers"]]) {
    const result = row(calculatePlan(inputs({ Clonmel: peak })));
    assert.equal(result.initial, expected);
    assert.equal(result.action, expected);
    if (expected === "Standby") assert.match(result.reasons.join(" "), /check pumps/);
    if (expected === "Barriers") assert.match(result.reasons.join(" "), /18:00/);
  }
});

test("Orange or Red rain escalates once, from Normal or Standby, capped at Barriers", () => {
  for (const [level, peak, expected] of [
    ["Orange", 5, "Standby"], ["Red", 10, "Barriers"], ["Red", 20, "Barriers"],
  ]) {
    const input = inputs({ Clonmel: peak });
    input.weather.towns.Clonmel.active = [warning(level, "Rain"), warning("Orange", "Rain")];
    assert.equal(row(calculatePlan(input)).afterWarning, expected);
  }
});

test("Yellow is mentioned and non-rain Orange/Red does not escalate", () => {
  const input = inputs();
  input.weather.towns.Clonmel.active = [warning("Yellow", "Rain"), warning("Red", "Wind")];
  const result = row(calculatePlan(input));
  assert.equal(result.afterWarning, "Normal");
  assert.equal(result.warnings.length, 2);
  assert.match(result.reasons.join(" "), /Yellow warning present/);
});

test("future rain warning must start before the end of the 48-hour window", () => {
  for (const [start, result] of [[47.99, "Standby"], [48, "Normal"], [49, "Normal"]]) {
    const input = inputs();
    input.weather.towns.Clonmel.future = [warning("Orange", "Rainfall", start, 60)];
    assert.equal(row(calculatePlan(input)).afterWarning, result);
  }
  const expired = inputs();
  expired.weather.towns.Clonmel.active = [warning("Red", "Rain", -3, 0)];
  assert.equal(row(calculatePlan(expired)).afterWarning, "Normal");
});

test("zero Sheet flow override and Orange/Red rehearsal warnings preserve live inputs", () => {
  for (const level of ["orange", "red"]) {
    const input = inputs({ Clonmel: 70 });
    Object.assign(input.sheet.rows[0], { flow_override_m3s: 0, warning_override: level });
    const result = row(calculatePlan(input));
    assert.equal(result.livePeak, 70);
    assert.equal(result.effectivePeak, 0);
    assert.equal(result.initial, "Normal");
    assert.equal(result.afterWarning, "Standby");
    assert.equal(result.rehearsal.length, 2);
    assert.equal(input.forecast.towns.Clonmel.peak, 70);
  }
});

test("Bandon without barrier sets receives all Standby measures and consumes no crew slot", () => {
  const input = inputs({ Bandon: 100, Mallow: 40, Fermoy: 35 });
  input.sheet.rows.find((item) => item.town === "Bandon").barrier_sets = 0;
  const result = calculatePlan(input);
  const bandon = row(result, "Bandon");
  assert.equal(bandon.afterWarning, "Barriers");
  assert.equal(bandon.action, "Standby");
  assert.equal(bandon.crew, null);
  assert.equal(bandon.areaManager, true);
  assert.match(bandon.reasons.join(" "), /Confirm staff on call, check pumps and stage sandbags/);
  assert.ok(result.crews.every((crew) => !crew.assignedTowns.includes("Bandon")));
});

test("Mallow van restriction comes from the current notes and can be lifted", () => {
  const input = inputs({ Bandon: 30, Mallow: 40 });
  const mallow = input.sheet.rows.find((item) => item.town === "Mallow");
  mallow.notes = "Mallow crew van in repair: the Mallow crew can work in Mallow only tonight";
  let result = calculatePlan(input);
  assert.equal(result.restricted, true);
  assert.equal(row(result, "Mallow").crew, "Mallow");
  assert.equal(row(result, "Bandon").action, "Standby");
  assert.equal(row(result, "Bandon").areaManager, true);
  mallow.notes = "Normal service";
  result = calculatePlan(input);
  assert.equal(result.restricted, false);
  assert.equal(row(result, "Bandon").crew, "Mallow");
});

test("crew slots respect geography and rank by full above-P99 percent, then higher peak", () => {
  const input = inputs({ Athlone: 30, Ennis: 45, "Carrick-on-Shannon": 60 });
  input.historical.towns.find((item) => item.town === "Carrick-on-Shannon").p99_m3s = 40;
  let plan = calculatePlan(input);
  assert.equal(row(plan, "Ennis").crew, "Athlone");
  assert.equal(row(plan, "Carrick-on-Shannon").crew, "Athlone");
  assert.equal(row(plan, "Athlone").areaManager, true);
  input.forecast.towns.Athlone.peak = 30.00001;
  plan = calculatePlan(input);
  assert.equal(row(plan, "Athlone").crew, "Athlone");
  assert.equal(row(plan, "Carrick-on-Shannon").areaManager, true);
  assert.ok(plan.crews.every((crew) => crew.assignedTowns.length <= crew.capacity &&
    crew.assignedTowns.every((town) => crew.eligibleTowns.includes(town))));
});

test("Fermoy can move to either eligible crew to preserve priority and use capacity", () => {
  for (const [peaks, crew] of [
    [{ Fermoy: 100, Clonmel: 70, Enniscorthy: 60, Mallow: 50, Bandon: 40 }, "Mallow"],
    [{ Fermoy: 100, Clonmel: 70, Mallow: 60, Bandon: 50, Enniscorthy: 40 }, "Clonmel"],
  ]) {
    const result = calculatePlan(inputs(peaks));
    assert.equal(row(result, "Fermoy").crew, crew);
    assert.equal(result.rows.filter((r) => r.crew).length, 4);
    assert.equal(row(result, Object.keys(peaks).at(-1)).areaManager, true);
  }
});

test("missing or stale live input cannot imply a cleared Normal recommendation", () => {
  const input = inputs({ Bandon: 25 });
  input.sheet.freshness = "stale";
  input.weather.freshness = "stale";
  input.weather.towns.Clonmel.active = [warning("Red", "Rain")];
  input.forecast.towns.Clonmel = { status: "incomplete", peak: null };
  const plan = calculatePlan(input);
  assert.equal(row(plan).status, "incomplete");
  assert.equal(row(plan).initial, null);
  assert.equal(row(plan, "Bandon").crew, null);
  assert.equal(row(plan, "Bandon").status, "provisional");
  assert.equal(row(plan, "Fermoy").status, "provisional");
  const staleForecast = inputs();
  staleForecast.forecast.stale = true;
  assert.equal(row(calculatePlan(staleForecast)).initial, null);
  const noThresholds = inputs();
  noThresholds.historical.towns[0].baseline_complete = false;
  assert.equal(row(calculatePlan(noThresholds)).initial, null);
});

test("Rule 8 handles ties and compares the two four-winter groups", () => {
  const report = { ranking: { status: "complete", most_events: 11, towns: ["Clonmel", "Mallow"] },
    towns: [{ town: "Clonmel", first_four_events: 3, last_four_events: 5 },
      { town: "Mallow", first_four_events: 6, last_four_events: 2 }] };
  assert.deepEqual(getWinterResult(report), { mostEvents: 11, leaders: [
    { town: "Clonmel", firstFour: 3, lastFour: 5, lastFourHadMore: true },
    { town: "Mallow", firstFour: 6, lastFour: 2, lastFourHadMore: false },
  ] });
  report.ranking.status = "incomplete";
  assert.equal(getWinterResult(report), null);
});

test("temporary flow overrides recalculate whole-plan allocation without mutation", () => {
  const input = inputs({ Clonmel: 22, Fermoy: 40, Enniscorthy: 50, Mallow: 60, Bandon: 70 });
  const original = structuredClone(input);
  const result = whatIf(input, "Clonmel", 150);
  assert.equal(row(calculatePlan(input)).crew, null);
  assert.equal(row(result).crew, "Clonmel");
  assert.equal(row(result).livePeak, 22);
  assert.equal(row(result).effectivePeak, 150);
  assert.equal(row(result, "Fermoy").areaManager, true);
  assert.deepEqual(input, original);
});

const cell = { latitude: 52, longitude: -8 };
const history = { model_latitude: 52, model_longitude: -8 };
const dates = forecastDates(now);
function forecast(values) {
  return { ...cell, utc_offset_seconds: 0, daily_units: { river_discharge: "m³/s" },
    daily: { time: dates, river_discharge: values } };
}

test("forecast preserves valid zero and never fills null days or uses a mismatched cell", () => {
  assert.equal(parseForecast(forecast([0, 10, 1]), cell, history, dates).peak, 10);
  const incomplete = parseForecast(forecast([0, null, 1]), cell, history, dates);
  assert.equal(incomplete.peak, null);
  assert.deepEqual(incomplete.daily.map((day) => day.value), [0, null, 1]);
  assert.equal(parseForecast(forecast([1, 2, 3]), cell, { ...history, model_latitude: 51 }, dates).peak, null);
});

test("forecast sends documented parameters and reports failed fetch as unavailable", async (t) => {
  const definitions = names.map((town) => ({ town, model_grid_coordinates: cell }));
  const historical = { towns: names.map((town) => ({ town, ...history })) };
  let success = true;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get("models"), "forecast_v4");
    assert.equal(params.get("daily"), "river_discharge");
    assert.equal(params.get("forecast_days"), "3");
    assert.equal(params.get("timezone"), "GMT");
    assert.equal(params.get("cell_selection"), "nearest");
    assert.equal(params.get("latitude").split(",").length, 8);
    assert.equal(options.cache, "no-store");
    return success ? { ok: true, json: async () => names.map(() => forecast([1, 4, 3])) }
      : { ok: false, status: 503 };
  });
  assert.equal((await refresh(definitions, historical, () => now)).towns.Clonmel.peak, 4);
  success = false;
  const failed = await refresh(definitions, historical, () => now);
  assert.equal(failed.retrievedAt, null);
  assert.match(failed.error, /503/);
});
