# Prompt 12 — River Watch AI Assistant

## Comparison and contextual warning regression

The reported comparison and follow-up run through the simulated interface with the supplied test flows. Both towns are Normal before the warning. Fermoy is closer to each town-specific threshold on a percentage basis. The display uses the calculated conclusion when the mocked AI names the wrong town. The shared Orange warning is normalised and calculated once for the full group. Three-town and ambiguous references, explicit town precedence, crew capacity and scenario isolation were also exercised. All 52 automated tests passed. The tests did not make a live OpenAI request.

## Public session-key regression

The simulated browser exercises the official GitHub Pages URL, authorisation header, transient key lifecycle, five mandatory questions, six keyless suggestions and refresh-before-answer behaviour. An open-ended follow-up receives recent conversation and newly refreshed project context. OpenAI responses were mocked. The JavaScript and Python suites passed 50 tests in total. Hosted authentication and live browser responses remain to be tested.

## Implementation

- Settings with a masked, page-session API key, clear action, model selector and a small Responses API connection test.
- Chat with six suggested questions, three recent exchanges of context, and a refreshed deterministic plan for every question. Context includes freshness, live and rehearsal values, notes, warning details, resources, crew allocation and Rule 8.
- JavaScript-only calculations for hypothetical changes in one town's flow, warnings and resources. The model can request one validated scenario and explain the returned calculations. A scenario has no Sheet, forecast or dispatch write path.
- GitHub Pages-compatible plain HTML, CSS and JavaScript. OpenAI traffic goes directly to its API from the demo browser. The README records production backend and key-safety requirements.

## Test evidence

**30 passed, 0 failed** using Node's test runner.

| Suite | Passed | Checks |
|---|---:|---|
| AI assistant | 7 | Missing key and accidental chat entry; safe HTTP and network errors; context and key isolation; deterministic scenario tool round trip; both suggested scenarios; six clickable suggestions and simulated settings/chat; clarification for an uncalculated what-if. |
| Flood rules and forecast | 14 | Thresholds, warning escalation, resource constraints, allocation, stale data, Rule 8, immutable what-if and forecast integrity. |
| Weather warnings | 8 | County mapping, timing, severity and failure handling. |
| Tonight's Plan page | 1 | Simulated refresh and display with the real local historical summary and winter results. |

Tests used mocked API responses and a dummy credential. No real credential or live AI answer was recorded. An unauthenticated OpenAI CORS preflight attempt from Codex returned curl exit 7 before HTTP. Live authentication, billing, model access and CORS remain to be verified from the browser using **Test Connection**.

Sources: [OpenAI Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create), [function calling](https://developers.openai.com/api/docs/guides/function-calling), [GPT-5.4 nano model documentation](https://developers.openai.com/api/docs/models/gpt-5.4-nano), and [OpenAI key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).


## Final AI correction

The button previously passed a specific scenario ID. Typed equivalents used AI argument extraction, which could specify zero sets without raising the simulated flow. The scenario now resolves locally for both entry paths. Tests use the real saved Bandon threshold, assert a display value of 37.53 m³/s, Barriers required, Standby recommended, no crew assignment, an Area Manager flag, and unchanged live inputs and plan. A deliberately contradictory mock response confirms that the user-visible explanation follows the calculated output. The complete recalculated eight-town plan and three-crew allocation are supplied separately from the live plan. The four live suggestions and two scenario suggestions were checked for the relevant context. Chat bullets now have list spacing without nested bubble styling. **38 JavaScript tests passed.** The final browser check of both entry paths with live feeds and an account key remains pending.

## Operational communication verification

**43 JavaScript tests and 6 Python tests passed.** Five added assistant tests exercise the actual prompt sent to OpenAI, plain-language Clonmel answers at zero flow and above P99, stale warning wording, a mixed nightly plan, Mallow-only coverage, the Bandon shortfall and Area Manager referral, Rule 8, Fermoy and duplicate oversight wording. The simulated model intentionally returned misleading technical text. Suggested answers followed the existing deterministic plan or saved winter results; technical field leakage was filtered for the tested open-ended response. Existing tests still cover safe Markdown, the original credential gate and scenario isolation.

The assertions used mocked OpenAI responses and deterministic test inputs, with real saved winter results where relevant. No live OpenAI reply, new browser walkthrough or deployment was performed for this refinement.
