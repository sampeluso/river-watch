const test = require("node:test");
const assert = require("node:assert/strict");
const { createStore, fetchOfficialFeed, parseFeed } = require("../weather-warnings.js");

const now = Date.parse("2026-01-02T12:00:00Z");
const timestamp = new Date(now).toISOString();

function warning(regions, level = "yellow", fields = {}) {
  return {
    status: "Warning", type: "Rain", level, regions,
    onset: "2026-01-02T10:00:00+00:00", expiry: "2026-01-02T13:00:00Z",
    headline: "Test headline", description: "Test description",
    ...fields,
  };
}

test("county codes cover all eight towns, including both sides of county boundaries", async () => {
  const counties = {
    EI26: ["Clonmel"], EI04: ["Fermoy", "Mallow", "Bandon"], EI30: ["Enniscorthy"],
    EI03: ["Ennis"], EI29: ["Athlone"], EI14: ["Carrick-on-Shannon"],
    EI24: ["Athlone", "Carrick-on-Shannon"],
  };
  for (const [county, towns] of Object.entries(counties)) {
    const store = createStore(async () => [warning([county])], () => now);
    const snapshot = await store.refresh();
    assert.deepEqual(Object.keys(snapshot.towns).filter((town) =>
      snapshot.towns[town].status === "active"), towns);
  }
});

test("nationwide and multi-county warnings retain details and highest severity", async () => {
  const nationalCodes = "01 02 03 04 06 07 10 11 12 13 14 15 16 18 19 20 21 22 23 24 25 26 27 29 30 31"
    .split(" ").map((code) => "EI" + code);
  const feed = [
    warning(nationalCodes), warning(["EI04", "EI24"], "orange"), warning(["EI04"], "red"),
  ];
  assert.equal(parseFeed([warning(["Ireland"])], timestamp)[0].nationwide, true);
  const snapshot = await createStore(async () => feed, () => now).refresh();
  assert.equal(Object.values(snapshot.towns).filter((town) => town.status === "active").length, 8);
  assert.equal(snapshot.towns.Fermoy.highestActiveLevel, "Red");
  assert.equal(snapshot.towns.Athlone.highestActiveLevel, "Orange");
  assert.equal(snapshot.towns.Fermoy.active.length, 3);
  assert.equal(snapshot.towns.Fermoy.active[0].headline, feed[0].headline);
  assert.equal(snapshot.towns.Fermoy.active[0].description, feed[0].description);
  assert.equal(snapshot.towns.Fermoy.active[0].retrievedAt, timestamp);
  assert.equal(snapshot.towns.Clonmel.active[0].nationwide, true);
});

test("onset is inclusive, expiry is exclusive, and future warnings are separate", async () => {
  let clock = now;
  const feed = [
    warning(["EI26"], "red", { expiry: timestamp }),
    warning(["EI26"], "yellow", { onset: "2026-01-02T13:00:00+01:00" }),
    warning(["EI30"], "orange", { onset: "2026-01-02T12:01:00Z" }),
  ];
  const store = createStore(async () => feed, () => clock);
  const { towns } = await store.refresh();
  assert.equal(towns.Clonmel.highestActiveLevel, "Yellow");
  assert.equal(towns.Clonmel.active.length, 1);
  assert.equal(towns.Enniscorthy.status, "none");
  assert.equal(towns.Enniscorthy.highestFutureLevel, "Orange");
  clock += 60000;
  assert.equal(store.getSnapshot().towns.Enniscorthy.highestActiveLevel, "Orange");
});

test("valid empty arrays, marine alerts, and advisories do not create town warnings", async () => {
  const advisory = { status: "Advisory", type: "Advisory" };
  for (const feed of [[], [warning(["EI805"]), advisory]]) {
    const snapshot = await createStore(async () => feed, () => now).refresh();
    assert.ok(Object.values(snapshot.towns).every((town) => town.status === "none"));
    assert.equal(snapshot.freshness, "fresh");
  }
});

test("malformed arrays and unknown warning regions fail without becoming a clear status", async () => {
  for (const feed of [null, {}, [null], [warning([])], [warning(["UNKNOWN"])],
                     [warning(["EI26"], "yellow", { onset: "invalid" })]]) {
    const snapshot = await createStore(async () => feed, () => now).refresh();
    assert.equal(snapshot.towns.Clonmel.status, "unavailable");
    assert.equal(snapshot.retrievedAt, null);
  }
});

test("a transport failure marks unavailable or stale and preserves retrieval time", async () => {
  let feed = new Error("HTTP 503");
  const store = createStore(async () => {
    if (feed instanceof Error) throw feed;
    return feed;
  }, () => now);
  assert.equal((await store.refresh()).towns.Fermoy.status, "unavailable");
  feed = [warning(["EI04"])];
  assert.equal((await store.refresh()).towns.Fermoy.highestActiveLevel, "Yellow");
  feed = new Error("HTTP 503");
  const snapshot = await store.refresh();
  assert.equal(snapshot.towns.Fermoy.status, "stale");
  assert.equal(snapshot.towns.Fermoy.highestActiveLevel, null);
  assert.equal(snapshot.towns.Fermoy.active.length, 1);
  assert.equal(snapshot.retrievedAt, timestamp);
  feed = [];
  assert.equal((await store.refresh()).towns.Fermoy.status, "none");
});

test("snapshots become stale after five minutes and remove expired details", async () => {
  let clock = now;
  const store = createStore(async () => [warning(["EI03"])], () => clock);
  await store.refresh();
  clock += 300000;
  assert.equal(store.getSnapshot().towns.Ennis.status, "stale");
  clock += 3600000;
  assert.equal(store.getSnapshot().towns.Ennis.active.length, 0);
});

test("refresh bypasses cache and distinguishes HTTP and JSON failures", async (t) => {
  let reply = { ok: false, status: 503 };
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.equal(options.cache, "no-store");
    assert.ok(options.signal instanceof AbortSignal);
    return reply;
  });
  await assert.rejects(fetchOfficialFeed("https://example.invalid"), /HTTP 503/);
  reply = { ok: true, json: () => JSON.parse("") };
  await assert.rejects(fetchOfficialFeed("https://example.invalid"), /valid JSON/);
  reply = { ok: true, json: async () => [] };
  assert.deepEqual(await fetchOfficialFeed("https://example.invalid"), []);
});
