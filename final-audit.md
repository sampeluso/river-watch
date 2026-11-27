# River Watch final release audit

## Comparison and multi-town regression update

The mocked browser reproduced the reported Clonmel?Fermoy exchange. With the supplied test flows, Fermoy reached 39.08% of P95 and 23.67% of P99, compared with Clonmel at 38.62% and 23.07%. Both calculated recommendations were Normal. A deliberately contradictory AI response was discarded. The shared Orange rain warning moved both to Standby in the fixture. Further tests exercised three towns, explicit-town precedence, ambiguous references, warning normalisation, crew capacity and unchanged live inputs.

The full suite passed **46 JavaScript and 6 Python tests** in both the project and the deployment copy. OpenAI and browser interactions were simulated. Live hosted checks remain for the owner after upload. The user-provided key remains session-only for this academic demonstration. Production use requires a secure backend.

## Public AI session-key update

The official GitHub Pages address and localhost accept each user's own restricted key. Settings masks the field, clears it after capture, and holds the key only in tab memory until cleared, reloaded or left. Requests send it to OpenAI only as an HTTPS Authorization header. No key is stored in web storage, and no developer credential is shipped. A browser-held key remains accessible to page code and browser tooling. Use this architecture for the academic demonstration only.

The simulated official-site checks cover connection testing, missing keys, clearing and page exit, keyless suggestions, all five mandatory CA2 question paths and a contextual follow-up. Separate mocked error tests cover rejected keys, quota, rate limits and connectivity. The full suite passed 44 JavaScript and 6 Python tests. No authenticated OpenAI request or live hosted browser conversation was verified. Follow the [published AI browser check](../README.md#published-ai-browser-check) after replacing the updated files.

## Deployment preparation recheck

**27 November 2026 · Ready for staging. Hold publication until the live Sheet is checked.**

| Check | Result |
|---|---|
| Published Google Sheet | Direct HTTPS retry failed before an HTTP response with curl exit 7 for `docs.google.com:443`. Current rows and notes could not be verified. In a private browser window, open the published CSV from Team Resources, compare all eight rows with the CA2 starter table, confirm Bandon has 2 pumps and 0 barrier sets, check both override columns are blank, and check for duplicate or unexpected towns and personal or sensitive information. |
| Git | No `.git` metadata in the project or its parents. Git and GitHub CLI were unavailable in this shell. There was no configured local remote or accessible history to inspect. Use a new `river-watch` repository only if one does not already exist. If there is an existing repository, review its history and use its checkout. |
| Publication files | Checked the static entry point, scripts, styles, local SVGs, runtime JSON and required historical CSVs. Text scanning found no matches for the checked common token, private key, URL credential or email formats. The staging list excludes credentials, raw downloads, generated caches, logs and local images. |
| Pages | `index.html` and `.nojekyll` are in the root. All 24 checked local asset and runtime URLs resolve under `/river-watch/`. Use branch `main` and folder `/(root)`. |
| Tests and public mode | Rerun passed **44 JavaScript and 6 Python tests, 0 failures**. The simulated public browser exercised all six calculated suggestions without an OpenAI request and recorded the former localhost-only configuration. The release update above supersedes that setting. |

Follow the [PowerShell staging and publication steps](../README.md#github-pages-deployment) after checking the Sheet. After Pages is enabled, verify the three live feeds, desktop and mobile views, the six keyless suggestions and public Settings on the actual Pages URL. No repository was initialised, created, committed, pushed or published during this recheck.

**27 November 2026 · NOT READY to publish.** The static project passed its technical checks. Before publication, verify that the public Sheet contains the original fictional starter values and no personal information. The latest locally downloaded copy still had 500 pumps for Bandon, versus 2 in the assignment starter table. Its rehearsal override cells were blank. The live Sheet could not be read from this environment, so the snapshot does not establish its current contents. The target Git history and a real browser smoke test on the intended host also remain outstanding.

## Architecture and functional checks

The static dashboard uses HTML, CSS and JavaScript. The public Sheet supplies resources, Open-Meteo supplies discharge forecasts and Met Éireann supplies warnings. The deterministic plan combines them with relative JSON files produced by the Python/Pandas historical pipeline. Leaflet uses original crossing coordinates with OpenStreetMap tiles. Chart.js plots historical and forecast results. Officer records stay in browser storage. Open-ended AI uses the OpenAI Responses API with an in-memory session key on the official HTTPS site and localhost.

| View | Verification |
|---|---|
| Overview | Simulated navigation, plan updates, calculated KPIs and Leaflet marker status passed. Reviewed source status and timestamps. Provisional or incomplete rows use a review marker. |
| Tonight’s Plan | Simulated all-source refresh, rule calculation, retrieval times, allocation, officer decision and reason recording passed. |
| Team Resources | Mocked fresh, expired, malformed and failed Sheet responses passed. A last-successful snapshot retains its timestamp and is labelled stale. An incorrect town or invalid count rejects the refresh. Quoted notes, blank overrides and a valid zero retain their meanings. |
| Weather Warnings | Mocked valid empty feed, failed feed, malformed payload, stale snapshot, county matching, severity, current and upcoming warnings passed. Only a valid current feed can establish the absence of a warning. |
| Historical Analysis | Chart data and simulated chart wiring passed. Missing forecast points remain gaps. Reviewed relative files and independent data checks below. |
| AI Assistant | All six suggested questions run on a simulated public HTTPS repository URL without an OpenAI request. Fermoy and Bandon use the deterministic scenario engine. Safe Markdown and local mocked API requests passed. |
| Settings | Simulated public and localhost eligibility, key clearing and connection handling passed. The official site exposes the controls. |

Reviewed responsive CSS, narrow-width navigation and table overflow. The project owner previously reported successful browser checks for the three live sources and approved the dashboard, AI wording and Bandon scenario. This audit used simulated browser components and static inspection for the seven views. A fresh visual browser check at desktop and phone widths was not performed. Direct requests to all three live feeds returned curl exit 7 and HTTP status 000 before an HTTP response. This prevented verification of current payloads and browser CORS. The audit made no authenticated OpenAI call.

## Deterministic decision checks

- The exact P95 boundary enters Standby and the exact P99 boundary enters Barriers. Missing or incomplete forecast data cannot establish Normal. Discharge at or above P99 still requires Barriers when a valid warning feed has no qualifying warning.
- An active or upcoming Orange or Red rain warning within the next 48 hours escalates once, capped at Barriers. Yellow and non-rain warnings do not escalate. Both counties apply for split-county towns. Valid rehearsal overrides are identified, including zero flow.
- Crew allocation respects geography, capacity of two towns, percentage above P99 and the higher effective peak on a tie. Fermoy can use either eligible crew. The Mallow van restriction is read from the Sheet notes.
- Bandon's scenario uses P99 plus 1, displayed as 37.53 m³/s, and zero barrier sets. It requires Barriers, recommends Standby after resource checks, consumes no crew place and flags the Area Manager. Hypothetical changes leave the live forecast, Sheet and plan unchanged.
- The Duty Officer makes the final decision by 16:00. A decision and reason can be recorded locally. The dashboard sends no dispatch. Barrier erection by 18:00 and the Standby checklist are recommendations. Rule 9 directs coastal, tidal, road, insurance and individual-home questions to the council area office.

## Saved historical data

Independent checks of the daily CSVs confirmed eight towns, 3,653 unique finite non-negative observations per town, all expected dates from 1 January 2015 through 31 December 2024 and 29,224 valid baseline values. The separate January–March 2025 extension held 720 valid records and was excluded from the thresholds. Sorted-column linear interpolation matched all 16 saved percentiles, including Clonmel P99 at **129.32 m³/s**. Independent run counts matched all 72 town-winters, the first and last four winter totals and the three-way tie at **11 events** for **Clonmel, Mallow and Ennis**. The nine winters span 2016/17 to 2024/25.

GloFAS discharge and event counts are modelled. They cannot establish river conditions at a particular property, confirmed flooding, damage or the need for permanent defences. All eight cells remain provisional. The January 2020 comparisons indicated low bias at five of the six compared sites. Gauge reach and drainage area can differ. Athlone and Carrick-on-Shannon lack usable independent observations. The December 2025 boundary probe had no usable values. The confirmed full baseline ends in December 2024. [River validation](river-validation.md) · [Source register](data-sources.md)

## Tests, security and Pages readiness

- JavaScript **44 passed, 0 failed**, using `node --test scripts/*.cjs`. This includes simulated browser and feed tests and the added Sheet regression.
- Python **6 passed, 0 failed**, using `python -B -m unittest discover -s scripts -p "test_*.py"`. Independent saved-data checks are described above and are separate from this count.
- A static check resolved 24 distinct local paths and SVG fragment targets under a simulated `/river-watch/` URL. The root contains `index.html`, `.nojekyll`, scripts, styles, brand assets and the runtime JSON. Both daily CSVs and generated summary files remain present. Leaflet and Chart.js are version-pinned with integrity attributes. External tiles, CDNs and live feeds still require network access.
- A filename-only scan of readable project text found no matches for the checked common key formats, private-key headers, credentials in URLs or email-address patterns. The published CSV URL is a public read-only data link. The ignore rules cover environment files, private keys, caches, local PNG evidence and the design reference while preserving the historical datasets. Local image contents were not exhaustively screened. Keep them out of public staging.
- AI prose renders as safe DOM elements and text with no arbitrary HTML. Sheet notes are displayed as text and treated as data in AI context. Hypothetical calculations run in memory and write nothing to the Sheet. Officer decision reasons are local to that browser. Use fictional records during demonstrations.
- There was no Git checkout in the project or its parent directories, and Git and GitHub CLI were unavailable. Tracked files, remote configuration and any GitHub history therefore could not be audited. Inspect the actual target repository's tracked files and history before enabling Pages or pushing. No commit, push or deployment was made.
- The public demo offers the seven views, six keyless calculated answers and open-ended AI with a user-provided in-memory key. No backend or developer key is included. Browser key handling is limited to the academic demo.

## CA2 traceability

Reviewed the locally supplied NCI BDAIB CA2 brief, `BDAIB_CA2.pdf`. Page references point to the original brief, which remains outside the public project.

| Brief requirement | Project implementation and evidence |
|---|---|
| Task 1, live forecast, ten years on the same points, weather feed and team Sheet (pp. 3–4) | [Forecast](../river-forecast.js), [Sheet](../app.js), [Warnings](../weather-warnings.js), [Historical build](../scripts/build_historical_summary.py), [Sources](data-sources.md). Verify the published Sheet starter data and lecturer view-only access before hand-in. |
| Flood Plan Rules 1–7 and Rule 9 scope (p. 5) | [Rules](../flood-rules.js), [Plan and officer recording](../plan-ui.js), [Rule 9 display](../index.html), [Rule tests](../scripts/test_flood_rules.cjs), [Plan page test](../scripts/test_plan_page.cjs). |
| Rule 8 and Area Manager question (p. 5) | [Winter results](../data/winter_events.json) and independent verification above. |
| Task 1 public link and own AI model with key outside code (pp. 3, 8) | [Assistant](../ai-assistant.js) and [Deployment guide](../README.md#github-pages-deployment). Public open-ended AI is implemented with the assignment-permitted session key. Authenticated verification on the hosted site remains outstanding. |
| Task 3 testing and evidence (p. 7) | This audit and the [AI test evidence](ai-assistant-tests.md) support the separate expected-versus-actual exercise log. The coursework log, screenshots and usage or cost evidence were not audited as completed submission items. |
| Tasks 4 and 5, business implications and student reflection (p. 7) | Separate academic deliverables outside this dashboard audit. |

## Release checks for the project owner

1. Restore the starter Sheet values, including Bandon's 2 pumps, blank both override columns, and inspect the published CSV and notes for personal or sensitive information. Confirm lecturer access according to the brief.
2. Review staged files and any existing repository history for credentials and private files. Keep raw downloads, screenshots, credentials and the design reference outside the public commit.
3. On the intended `/river-watch/` URL when publishing is authorised, open a private browser window and check all seven views at desktop and phone widths. Refresh all three sources, check their live statuses and retrieval times, open a marker and charts, test all six suggested questions without a key, and test the public Settings connection, a live follow-up and Clear Key with your own restricted key.
