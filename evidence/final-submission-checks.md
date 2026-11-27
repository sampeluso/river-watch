# Final River Watch submission checks

## Test results

| Area | Evidence | Result |
|---|---|---|
| JavaScript suites | node --test scripts/*.cjs | 38 passed, 0 failed. Includes simulated Sheet, Open-Meteo and Met Éireann responses, Rules 1–8, crew and barrier constraints, expected Rule 8 ties, six suggestions, both Bandon entry paths, local decision recording, and navigation/map/chart wiring. |
| Historical Python suite | python -B -m unittest discover -s scripts -p "test_*.py" | 6 passed, 0 failed. |
| Saved data audit | Recomputed coverage, percentiles and winter events from the actual saved CSVs | 29,224 valid baseline records and 720 valid 2025 extension records. Eight P95/P99 pairs matched. Independent Clonmel P99 was 129.32 m³/s. All 72 winter counts and group totals matched. |
| Static Pages paths | Resolved HTML links and JSON paths against a simulated /river-watch/ project URL | 22 local paths and fragment targets passed. |
| User-reported browser tests | Prior project updates and acceptance for this stage | Sheet, forecasts, warnings, decision engine and localhost AI reported working. Dashboard design and Bandon scenario reported manually reviewed and accepted. |
| Final live feed attempts | Curl requests to Sheet, Flood API and Met Éireann | All three returned exit 7 before HTTP. Final live responses, Pages CORS, an authenticated AI response and a fresh mobile-device layout check were not verified from Codex. |

The Bandon scenario uses the saved P99 plus 1 m³/s and zero sets. It requires Barriers before resource checks, then recommends Standby with no crew and an Area Manager flag. The user-visible hypothetical explanation uses the calculated plan, including when a simulated AI response contradicts it.

## Security and deployment

A filename-only scan of readable project text found no matches for the checked OpenAI and common GitHub/cloud token formats, private-key headers or credentials embedded in URLs. Local screenshots are excluded from the public staging instructions and ignored by default. The current published Sheet contents could not be inspected in this environment. Review them before publication.

No .git metadata was found in the project or either parent workspace directory. Git and gh executables were unavailable. No tracked-file list, local commit history or configured remote exists in this checkout to audit. No remote repository was inspected, created or pushed. If an existing checkout is used for submission, audit that history independently before publishing.

Public origins cannot enable the OpenAI key controls. The key uses page memory on loopback origins and the AI client sends it only as an API authorization header. Public AI needs a secure backend. Deterministic scenarios remain available on the public site without credentials.

The project root contains index.html, relative JavaScript/CSS assets, town definitions, historical thresholds, winter summaries and both daily-flow CSVs. .nojekyll enables static branch publishing. No deployment has been performed.
