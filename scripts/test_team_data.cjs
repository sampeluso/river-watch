const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");

test("Sheet refresh distinguishes unavailable, fresh, stale and incorrect town coverage", async () => {
  const towns = ["Clonmel", "Fermoy", "Mallow", "Bandon", "Enniscorthy",
    "Ennis", "Athlone", "Carrick-on-Shannon"];
  const csv = ["town,county,river,crew_based_here,barrier_sets,pumps,sandbags,staff_on_call,flow_override_m3s,warning_override,notes",
    ...towns.map((town) => town + ',County,River,,0,2,3,4,0,,"Note, with a comma"')].join("\r\n");
  let body = null;
  let ageCallback;
  let requestOptions;
  const nodes = new Map();
  const element = () => ({ hidden: true, append() {}, replaceChildren() {}, addEventListener() {} });
  const window = { dispatchEvent() {} };
  vm.runInNewContext(readFileSync(join(__dirname, "../app.js"), "utf8"), {
    document: { createElement: element, querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, element());
      return nodes.get(selector);
    } },
    window, AbortController, structuredClone, CustomEvent: class {},
    setTimeout(callback, ms) { if (ms === 300000) ageCallback = callback; },
    clearTimeout() {},
    async fetch(_url, options) {
      requestOptions = options;
      return { ok: body !== null, status: 503, text: async () => body };
    },
  });
  const { refresh } = window.RiverWatchTeamData;
  assert.equal((await refresh()).freshness, "unavailable");
  assert.match(nodes.get("#team-status").textContent, /Unavailable/);
  body = csv;
  const good = await refresh();
  assert.equal(requestOptions.cache, "no-store");
  assert.equal(good.freshness, "fresh");
  assert.equal(good.rows.length, 8);
  assert.equal(good.rows[0].flow_override_m3s, 0);
  assert.equal(good.rows[0].warning_override, null);
  assert.equal(good.rows[0].notes, "Note, with a comma");
  ageCallback();
  assert.match(nodes.get("#team-status").textContent, /Stale/);
  for (const invalid of [csv.replace("Bandon", "An unrelated town"), csv.replace(",0,2,", ",,2,"), null]) {
    body = invalid;
    const failed = await refresh();
    assert.equal(failed.freshness, "stale");
    assert.equal(failed.retrievedAt, good.retrievedAt);
    assert.equal(failed.rows[3].town, "Bandon");
    assert.match(nodes.get("#team-status").textContent, /Stale/);
  }
});
