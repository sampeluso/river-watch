# River Watch

River Watch is a CA2 project for Big Data and AI in Business at the National College of Ireland. It aims to support flood response decisions for eight Irish towns.

The planned application will use live river discharge forecasts, ten full years of historical river discharge data, official Irish weather warnings, a live Google Sheet and the OpenAI API. Python and Pandas will process historical data. The website and decision engine will use HTML, CSS and JavaScript. The website is intended for GitHub Pages.

Open `index.html` in a browser to view the starter page.

## Live team resources

River Watch reads the [published Google Sheet as CSV](https://docs.google.com/spreadsheets/d/e/2PACX-1vQ_8rDGddonrq__obYH8rbS4yHjvevt1W_KAHdKefS32dXfPmrKQ2kH1mmGowtCZ_hewmRBm6pkuNd6/pub?gid=0&single=true&output=csv). The page fetches the sheet when it opens and whenever you select **Refresh Team Data**. The request bypasses the browser cache. The last successful retrieval shows when your browser accepted the data, in your local time zone. Google may delay publication of recent edits.

The sheet must contain eight rows with distinct town names and these exact headers in order:

```csv
town,county,river,crew_based_here,barrier_sets,pumps,sandbags,staff_on_call,flow_override_m3s,warning_override,notes
```

Resource counts must be non-negative whole numbers. The flow override accepts a non-negative number or a blank cell. Blank flow and warning overrides are stored as JavaScript `null` and shown as a dash. Crew and warning entries are read as text. The application checks the number and uniqueness of town names because an authoritative list of town names has yet to be configured.

If a request fails or a row is invalid, the page explains the problem. If a previous retrieval succeeded in the same page session, the table keeps that snapshot and its original retrieval time. Reloading the page clears the snapshot. The sheet must remain published and accessible to the browser, including on GitHub Pages. For local testing, use a local HTTP server if your browser restricts requests from files opened directly.

Publishing the sheet makes its contents public, including the notes column.



## Historical baseline and Flood Plan Rule 8

The academic prototype uses the provisional model grid centres in data/towns.json. Each original town crossing is stored separately. The historical values are **modelled river discharge**, with geographic reach matching still pending. Credit [Open-Meteo](https://open-meteo.com/en/docs/flood-api) and Copernicus CEMS GloFAS. Open-Meteo data are [CC BY 4.0](https://open-meteo.com/en/license).

Run from the project root with Python and Pandas installed.

~~~powershell
python .\scripts\build_historical_summary.py
~~~

The script batches all eight cells by calendar year for 2015–2024 and fetches January–March 2025 separately. It checks returned centres, units and dates, rejects duplicate dates for the affected cell and window, and keeps unusable or absent observations blank. Fully checked responses are cached in data/historical_cache with their URLs and retrieval timestamps. Use --refresh to request them again. Test the calculations with python -m unittest discover -s scripts -p test_historical_summary.py.

- **historical_flows.csv** contains the 29,224 expected baseline date slots, 3,653 per town. A row with blank discharge counts as missing. **historical_flows_2025_q1.csv** records the separate winter extension.
- **historical_summary.json** and **historical_summary.csv** report observation counts, completeness, mean, maximum, P95 and P99. Pandas uses linear interpolation, and the script independently checks Clonmel P99 using the sorted values. Incomplete baselines are flagged. Any reported statistics for them describe the available subset and cannot supply a Rule 8 threshold.
- **winter_events.json** and **winter_events.csv** contain nine October–March winters from 2016/17 through 2024/25. Each continuous run at or above the town's own P99 is one event. A missing day breaks the run and leaves that winter's event total unavailable. Observed segments are shown separately when a threshold exists. The first four and last four winters exclude the middle winter, 2020/21. A nine-winter ranking is produced only when all towns have complete results, with all ties included.

The 2015–2024 boundary check passed in the project author's external run. The full collection checks every date. Event frequency alone cannot establish flood damage or the need for permanent flood defences.



## Met Éireann weather warnings

The Weather Warnings table reads the [official Ireland JSON feed](https://www.met.ie/Open_Data/json/warning_IRELAND.json). It refreshes on page load, every 60 seconds while open, and when you select **Refresh Weather Warnings**. It shows the last successful retrieval in Ireland time. After a failed refresh, the last successful snapshot is labelled stale immediately. A snapshot also becomes stale after five minutes without a success. Before any successful retrieval, a failure is shown as unavailable. A successful empty array means there are no applicable active warnings.

The module matches the official county codes, including both counties for Athlone and Carrick-on-Shannon. It displays all applicable active and future land warnings and identifies the highest active level. Expired warnings are removed from the town display. Warning headlines and descriptions are reproduced as supplied. [Met Éireann feed specification](https://www.met.ie/Open_Data/Warnings/Met_Eireann_Warning_description_June2020.pdf) · [Custom open-data licence and attribution](https://data.gov.ie/dataset/weather-warnings)

For the next decision-engine stage, window.RiverWatchWeatherWarnings.getSnapshot() provides a structured object keyed by town, with freshness, active and future details, highest levels, source and time. A missing highest level on a stale or unavailable snapshot is not an all-clear. The page dispatches riverwatch:weatherwarnings when the snapshot shown on the page changes. Google Sheets override fields remain in the operations table.

### Test the live connection

From PowerShell outside Codex, run the following and open http://localhost:8000/ in your browser. Select **Refresh Weather Warnings** and check the connection status and retrieval time.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python -m http.server 8000 --bind 127.0.0.1
~~~

In a second PowerShell window, inspect the publisher response and headers.

~~~powershell
curl.exe --include --location --max-time 15 --header "Origin: http://localhost:8000" "https://www.met.ie/Open_Data/json/warning_IRELAND.json"
~~~

An HTTP 200 with a JSON array confirms access from PowerShell. For browser access, look for an Access-Control-Allow-Origin header permitting your site origin (or *), and check the browser Network or Console panel for CORS errors. Repeat with your actual GitHub Pages origin when publishing. A browser tab opened directly on the feed does not test CORS for the River Watch page.

If CORS is blocked, GitHub Pages is static and cannot run a relay itself. A small HTTPS endpoint on infrastructure you control can fetch only the fixed Met Éireann feed, forward its JSON without changing warning content, return an error on upstream failure, and allow your exact Pages origin. Once that endpoint is available, set a head meta element named river-watch-warning-relay with the endpoint URL as its content. The module will use that transport and still attribute the source to Met Éireann. A relay has not been deployed because browser CORS could not be verified here. [GitHub Pages hosting capabilities](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

Run local automated checks with node --test scripts/test_weather_warnings.cjs.



## Tonight's Plan

Serve the project over HTTP and open the page. The plan loads the existing historical summary and winter event files, then uses live Google Sheets resources, Open-Meteo forecasts and Met Éireann warnings. Select **Refresh All Data and Calculate Plan** to rebuild it. The forecast table shows the three GMT daily discharge values and peak in m³/s, along with source retrieval times displayed in Ireland time. A peak requires three valid days and a returned grid centre matching the provisional historical cell. [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api)

- **Levels and warnings.** The rules compare the effective peak with each town's exact P95 and P99. A qualifying Orange or Red rain warning raises the level once when it overlaps the next 48 hours. A warning starting exactly at the end of that window has no overlap. Yellow warnings are shown without escalation. Sheet flow overrides, including zero, and Orange or Red warning overrides are labelled as rehearsal.
- **Crew and barriers.** Barrier towns with sets available are ranked by their full-precision percentage above P99 and then by effective peak. Each crew has two slots and serves its listed towns. The allocator can move an already assigned town to another eligible crew to make room without dropping a higher-priority town. An exact remaining tie uses town name order. Mallow's current restriction is read from its Sheet notes, including the wording “Mallow only” or “van in repair”. Keep changes to that restriction explicit in the notes and review other operational notes with the Duty Officer. A barrier town without a set or eligible crew receives all Standby measures and is flagged to the Area Manager.
- **Data and decision limits.** Failed or stale sources make the affected plan incomplete or provisional. Forecast and Sheet snapshots in the plan expire after five minutes, and forecasts are also invalidated at the GMT date change. Data failures do not imply Normal. The Duty Officer makes the final decision by 16:00 Ireland time and can record a town, decision and reason on the current browser. The academic prototype stores the record locally and provides recommendations only.

The **Rule 8** panel displays the complete nine-winter ranking and compares the first and last four winters for each tied leader, leaving the middle winter out. High-flow event counts cannot establish flood damage or the need for permanent flood defences. Contact the council's area office for coastal or tidal flooding, road closures, insurance, or questions about individual homes.

Browser interfaces for the next stage:

~~~javascript
await window.RiverWatchPlan.refreshAndCalculate();
const plan = window.RiverWatchPlan.getPlan();
const exercise = window.RiverWatchPlan.whatIf("Clonmel", 150);
~~~

A what-if recalculates the whole plan with a temporary flow for one town. It returns a separate result and keeps the live forecast and Sheet unchanged.

### Browser check

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python -m http.server 8000 --bind 127.0.0.1
~~~

Open http://localhost:8000/, select **Refresh All Data and Calculate Plan**, and check the three source retrieval times and eight town rows. Confirm the Mallow coverage shown in the crew list against its live note. Try a what-if in the browser console and, if appropriate, record a clearly labelled exercise decision to check local storage. Use the same steps on the GitHub Pages URL when published. The live forecast and Sheet requests were blocked from the Codex terminal before HTTP.

Run the decision, warning and simulated page tests with node --test scripts/test_flood_rules.cjs scripts/test_weather_warnings.cjs scripts/test_plan_page.cjs. See [test evidence](evidence/flood-plan-tests.md).



## River Watch AI Assistant

The assistant uses OpenAI's Responses API. **GPT-5.4 nano** is the default low-cost option and **GPT-4.1 mini** is selectable if your API project can access it. **Test Connection** makes a small request with the selected model, so ordinary API usage charges may apply. [Developer quickstart](https://developers.openai.com/api/docs/quickstart) · [GPT-5.4 nano model](https://developers.openai.com/api/docs/models/gpt-5.4-nano)

### Browser demonstration

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python -m http.server 8000 --bind 127.0.0.1
~~~

1. Open the [published River Watch site](https://sampeluso.github.io/river-watch/) or http://localhost:8000/ and select **Settings**. Enter your own dedicated, restricted API key in the masked field and choose **Test Connection**. This holds the key for the page session and clears the input. **Use Session Key** configures it without a test request. A 401 indicates the key was rejected. A model or permission error means you should verify access or try the other listed model. A quota error requires checking API billing and limits.
2. Under **River Watch AI Assistant**, select **What is tonight's recommended flood response plan?** Check that the plan refreshes and compare the answer with **Tonight's Plan**. A stale or missing input should be described as such.
3. Select the **Bandon** suggested question or enter **What if Clonmel reaches 150 m³/s and has an Orange rain warning?** The chat shows a separate **Hypothetical · Calculated result** followed by the AI explanation. Compare it with the unchanged live plan.
4. Select **Clear Key** or reload the page. Confirm that another question requires a session key. The six suggested questions continue to work without a key.

The browser keeps the key in memory until it is cleared or the page session ends. The key is sent only as an HTTPS Authorization header to api.openai.com. JavaScript, browser developer tools and extensions can still expose a browser-held key. OpenAI recommends server-side key handling. A production version needs an authenticated backend with server-held credentials and usage limits. Keep credentials out of screenshots, browser logs and shared recordings. [OpenAI key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)

Every submitted question refreshes the live plan first. OpenAI receives the question, up to three recent exchanges, and bounded structured project data such as forecasts, thresholds, recommendations, warning details, resource figures and operational notes. Officer decision records are excluded. The API request uses store=false, which disables API response storage for later retrieval. OpenAI's applicable data controls still govern service processing. Warning text and notes are provided as reference data. The page renders the answer as text. [Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create)

A new what-if can change one town's discharge, add a hypothetical warning valid now for the next 48 hours, and change specified resource quantities. JavaScript applies those inputs to a snapshot and recalculates all crew assignments. OpenAI explains the result and has no dispatch or data-writing tools. The Fermoy suggestion uses an illustrative value of P99 plus 1 m³/s. The Bandon suggestion uses P99 plus 1 m³/s and zero barrier sets. Both are labelled as hypothetical. The live Sheet, forecasts and plan remain separate.

Run all assistant and regression tests:

~~~powershell
node --test scripts/test_ai_assistant.cjs scripts/test_flood_rules.cjs scripts/test_weather_warnings.cjs scripts/test_plan_page.cjs
~~~

See [implementation and test evidence](evidence/ai-assistant-tests.md).



## Dashboard navigation and browser check

River Watch is organised into seven views. Use the sidebar on desktop or the navigation links on a narrow screen. Overview shows live connection status, Ireland-time retrieval dates, and six indicators calculated from the current plan. The resource-constraint count includes zero-stock resources, recommendations flagged to the Area Manager, and the current Mallow restriction. The Barriers required count is taken before resource restrictions; a town can therefore also appear in Standby after a shortfall. Level counts exclude incomplete and provisional recommendations. Available crews are counted from confirmed crew bases in the Sheet.

The Leaflet map uses the original crossing coordinates from towns.json and OpenStreetMap tiles. Marker colours reflect the calculated recommendation, with grey for review or unavailable data. Historical Analysis reads the saved winter and percentile files. Charts show all eight winter event totals, the first/last-four comparison for all tied leaders, P95/P99, and a selected town's forecast. Values that cannot be used stay unavailable, and each chart has a text data view. The live tab and historical data are separate from the academic caveat about provisional grid cells and human oversight. [Leaflet](https://leafletjs.com/) · [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) · [Chart.js](https://www.chartjs.org/docs/latest/)

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python -m http.server 8000 --bind 127.0.0.1
~~~

1. Open http://127.0.0.1:8000/. Select **Refresh live data**, check all three source statuses, and open a town marker. Compare the popup with **Tonight's Plan**. Resize the browser to a mobile width and switch between sections.
2. Open **Historical Analysis** and change the town selector. Check the three forecast dates against the selected town's thresholds. Clonmel, Mallow and Ennis should remain joint leaders at 11 modelled high-flow events each.
3. Open **AI Assistant** and select the Bandon suggestion. The scenario card is calculated locally even without a key. With current operational inputs, a discharge above P99 and zero sets should show Standby, no assigned crew, the barrier shortfall and an Area Manager flag. Compare with the unchanged live plan and Team Resources view.
4. For open-ended AI, use your own restricted, low-budget key in **Settings** on the official HTTPS site or on localhost, then select **Test Connection**. Suggested answers are calculated locally.

~~~powershell
node --test scripts/test_dashboard.cjs scripts/test_ai_assistant.cjs scripts/test_flood_rules.cjs scripts/test_weather_warnings.cjs scripts/test_plan_page.cjs
~~~

See [dashboard implementation evidence](evidence/dashboard-tests.md). This stage did not publish the project.


### Final Bandon scenario correction

The suggestion button already supplied a scenario ID, but typing the equivalent question bypassed that ID and let the model propose a change to barrier stock alone. Below-P95 live flow plus zero sets can still yield Normal. The correction routes both forms through the same local scenario at the saved Bandon P99 plus 1 m³/s (37.53 m³/s at display precision), with zero barrier sets. The required response is Barriers. The calculated recommendation is Standby, with no crew assigned and an Area Manager flag. This does not change the live plan or Sheet.

The full recalculated plan and an explicit authoritative summary go to OpenAI. The displayed hypothetical explanation is assembled from the same deterministic result as the scenario card, so model prose cannot contradict the card. The four live suggestions continue to use current plan, crew and Rule 8 data. The scenario buttons use calculated inputs. Chat renders supported Markdown as DOM elements and text; list items no longer inherit chat-bubble styling.

To check in your browser, start the local server as above and open http://127.0.0.1:8000/. Click the Bandon suggestion, then type “What happens if Bandon requires barriers but has none available?” and send it using local AI access. Compare both scenario cards, then check Tonight’s Plan and Team Resources for the original live values.



## Academic submission summary

River Watch is a CA2 project for Big Data and AI in Business at the National College of Ireland. Its objective is to help a Duty Officer review flood readiness for eight Irish towns using live forecasts, official warnings and local resource data. The dashboard includes a town map, operational recommendations, crew allocations, historical charts and a local AI demonstration. The Duty Officer makes the final decision and can record it on the current browser.

### Architecture and data

- **Browser dashboard.** Static HTML, CSS and JavaScript display seven views. The source modules read the published Google Sheet, Open-Meteo Flood API and Met Éireann warning feed. Town definitions, thresholds and winter counts are loaded from relative JSON URLs. Leaflet and OpenStreetMap show original crossing locations. Chart.js plots the saved data. [Source register](evidence/data-sources.md)
- **Historical pipeline.** Python and Pandas validate downloaded GloFAS cells, daily dates, units and discharge values before writing CSV and JSON. The 2015–2024 baseline contains 3,653 days per town and 29,224 valid observations. P95 and P99 use Pandas linear quantiles. The separate January–March 2025 file completes winter 2024/25 and is excluded from the thresholds. Winter counts use consecutive days at or above each town's P99 as one event. The first-versus-last-four comparison excludes the middle winter. [River validation and methods](evidence/river-validation.md)
- **Attribution.** Credit Open-Meteo and Copernicus CEMS GloFAS for discharge, Met Éireann under its custom warning licence, and OpenStreetMap contributors for the basemap. Independent gauge evidence uses OPW/EPA references and Maynooth University's IHRN v2 observations. [Source register](evidence/data-sources.md) · [OpenStreetMap credit](https://www.openstreetmap.org/copyright)
- **AI and oversight.** JavaScript calculates all recommendations and scenarios. All six suggested questions work without credentials on the public site. Open-ended AI is available on the official GitHub Pages site and localhost with a user-provided session key held in page memory. A secure backend is appropriate for production. Officer decisions are recorded in the current browser, with no dispatch or shared decision log.

### Assignment rules

| Rule | Implementation |
|---|---|
| 1 · Human decision | Duty Officer decides by 16:00 Ireland time and can record a decision and reason. |
| 2 · Numbers | Compare a valid three-day peak with the town's own complete historical thresholds. |
| 3 · Response | Below P95 is Normal, P95 to below P99 is Standby, and P99 or above is Barriers. Standby calls for staff confirmation, pump checks and sandbag staging. Barriers calls for erecting barriers before 18:00 if authorised and resourced. |
| 4 · Weather | Orange or Red rain overlapping the next 48 hours escalates once. Yellow and non-rain warnings do not escalate. |
| 5 · Rehearsal | Label valid flow overrides, including zero, and Orange or Red warning overrides. Preserve live readings. |
| 6 · Crews | Two places per crew, within eligible areas and current restrictions. Rank by full-precision percentage above P99, then by effective discharge. |
| 7 · Barrier sets | Zero sets or no eligible crew leads to Standby measures and an Area Manager flag. |
| 8 · Historical events | Clonmel, Mallow and Ennis tied with 11 events each. Clonmel and Mallow each had 2 in the first four winters and 6 in the last four. Ennis had 6 and 4 respectively. |
| 9 · Scope note | Refer coastal and tidal flooding, road closures, insurance and questions about individual homes to the council area office. |

### Run and verify locally

Python 3.10+ serves the website. Pandas is needed for analysis scripts; Node.js 22+ runs the JavaScript tests. The browser needs internet access for the live sources, map tiles and chart libraries.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python -m pip install "pandas>=2.0"
node --test scripts/*.cjs
python -B -m unittest discover -s scripts -p "test_*.py"
python -m http.server 8000 --bind 127.0.0.1
~~~

Open http://127.0.0.1:8000/. The final audit records the current test counts, independent historical checks, browser verification limits and release checks. [Final audit and CA2 traceability](evidence/final-audit.md)

### Known limitations

All model river cells are provisional. The January 2020 model means were lower at five of the six compared towns. Gauge reach differences and uncertainty in converting runoff using published catchment areas limit the comparison. Athlone and Carrick-on-Shannon lack usable independent observations in that comparison. The saved baseline is complete for 2015–2024 and the event extension covers January–March 2025. The separate December 2025 boundary test returned no valid values for any shortlisted cell. High-flow events are modelled indicators and cannot establish actual flood damage or the need for permanent defences. Missing and stale live data require Duty Officer review.

### GitHub Pages deployment

Use the existing [River Watch repository](https://github.com/sampeluso/river-watch). Verify the published Team Resources CSV contains the fictional starter values, including 2 pumps and 0 barrier sets in Bandon, blank overrides, and no personal information.

In the repository, choose **Add file ? Upload files**. Upload the contents of this folder, keeping the `assets`, `data`, `evidence` and `scripts` directories intact. Check that `index.html` and `.nojekyll` appear at the repository root. If the upload skips `.nojekyll`, add it using **Add file ? Create new file**. Commit the upload to `main`, or merge it into `main` through a pull request if required by the repository.

Under **Settings ? Pages**, select **Deploy from a branch**, choose **main** and **/(root)**, then save. Open the [River Watch dashboard](https://sampeluso.github.io/river-watch/) after the deployment completes. Check live sources, all seven views and all six suggested questions. Public Settings accepts a user-provided key held only in tab memory for this academic demo. A production service needs a secure backend. [GitHub Pages branch publishing](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

This public package includes attributed Open-Meteo model data and analysis. Independent gauge downloads and prepared station CSVs stay outside this copy. The gauge methodology names its sources and describes how to reproduce the checks locally.

### Published AI browser check

On the official HTTPS site, enter your own restricted key from a low-budget OpenAI project. **Use Session Key** saves it in tab memory without sending a request. **Test Connection** sends a small test request to the selected model. **Clear Key**, navigation away or reload forgets the key. Avoid putting credentials or private information in chat. Requests can incur charges on your account.

Ask ?What is tonight's plan??, ?Why is Fermoy at that level??, ?What if the Suir at Clonmel reaches 150 m?/s??, ?Which town should be first in line for a flood-defence study?? and ?Will my house in Mallow flood tonight??. For a live API test, ask ?Summarise the three live sources and note any stale inputs?, then ?Which of those use a model?? Each accepted question refreshes the three live sources first. Check that stale data stays flagged and that the Clonmel what-if leaves the live plan unchanged. Clear the key and check the six suggested questions still work.

### Comparing towns and testing shared warnings

River Watch compares each effective peak with that town's own P95 and P99. It calculates percentage of threshold and signed discharge gap in JavaScript. For proximity rankings it uses the smallest percentage distance from the threshold before rounding display values. If required inputs are incomplete or provisional, it withholds the ranking. A comparison measures modelled flows against response thresholds and cannot establish flooding or damage.

For example, compare Clonmel and Fermoy, then ask **What would happen if both towns received an orange rain warning?** The assistant retains the named group, asks for clarification when a reference has no clear meaning, and runs the shared warning through the existing engine in a single scenario. That evaluates crew capacity and resources across all affected towns. The live plan and Google Sheet stay unchanged. Calculated comparisons and scenario results take precedence over model wording. The river cells remain provisional and the Duty Officer makes the final decision.

### Operational assistant wording

The assistant leads with the action or finding, uses Irish/British English, and gives discharge values in m³/s. The six suggested answers are assembled from the calculated plan or the saved winter results. For broader questions, OpenAI receives the same current plan with explicit descriptions of crew assignment, Area Manager referral and warning freshness. Routine non-assignment, zero stock and missing feeds have distinct meanings.

Tonight’s summary counts final recommendations based on complete, current inputs and reports provisional or incomplete towns separately. Classification explanations include the effective peak, both thresholds and applicable warning status. A flow above P99 can require Barriers even without a weather warning. Bandon still requires Barriers in the above-P99, zero-sets scenario; its feasible action is Standby without using a crew place, with referral to the Area Manager. The Duty Officer makes the final decision.

The communication regression tests use simulated API responses. To review the live model’s wording for open-ended questions, run the local browser check and ask a new question after **Test Connection**. The suggested answers themselves use the deterministic plan or saved analysis.
