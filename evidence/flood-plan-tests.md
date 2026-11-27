# Flood Plan test evidence — 27 November 2026

**Result:** 23 JavaScript tests passed, 0 failed. Command executed from the project root:

~~~powershell
node --test scripts/test_flood_rules.cjs scripts/test_weather_warnings.cjs scripts/test_plan_page.cjs
~~~

| Suite | Passed | Coverage |
|---|---:|---|
| Decision engine and river forecast | 14 | Below and exactly at thresholds, one-time Orange/Red rain escalation, Yellow and non-rain exclusions, 48-hour boundaries, zero and warning overrides, Bandon barrier shortage, Mallow Sheet restriction, crew limits and priority, Fermoy reassignment, missing/stale inputs, Rule 8 ties, immutable what-if, missing daily flow, incorrect model cell and HTTP errors. |
| Met Éireann regression tests | 8 | County and dual-county matching, nationwide and overlapping warnings, active/future/expired states, empty and invalid feeds, stale snapshots and HTTP errors. |
| Page integration | 1 | Runs all page scripts with a simulated DOM and simulated live responses. Loads real local historical files. Verifies all three town tables, resource and weather refresh coordination, crew summary, Rule 8 display data, what-if and officer decision storage. |

The saved winter report gives Clonmel, Mallow and Ennis 11 events each. Clonmel and Mallow each had 2 events in the first four winters and 6 in the last four. Ennis had 6 in the first four and 4 in the last four. The 2020/21 winter is excluded from those group totals.

**Live verification limit:** curl returned exit 7 for both the Sheet and Open-Meteo in Codex, before an HTTP response. The tests used simulated live responses only. The user previously verified the Sheet and Met Éireann in their browser. The new combined live plan still needs the browser check in README.md. All model cells remain provisional.
