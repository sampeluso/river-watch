# Prompt 13 — Dashboard implementation and evidence

## Implementation

- Seven hash-addressable views with responsive navigation, colour-coded plan labels and a permanently visible academic and human-oversight notice.
- Overview refresh and KPI cards use the existing calculated plan, Sheet resources, forecast and warning snapshots.
- Leaflet markers use requested_coordinates from towns.json. Marker updates preserve existing objects, including town popups. Map tiles are attributed to OpenStreetMap contributors.
- Chart.js plots the saved winter counts, all tied leaders, and P95/P99 values. The town selector compares the chosen forecast against the two thresholds. Text data views remain available if the library cannot load.
- Assistant turns are rendered as bubbles. The limited Markdown renderer creates headings, bold text and lists with DOM text nodes. Raw tags, event attributes and link syntax remain text.
- The Bandon suggestion explicitly uses P99 plus 1 m³/s and zero sets. A separate deterministic scenario card appears before any AI request and shows changed inputs, action, crew allocation and constraints. The same card works without model access.
- API key entry and AI requests are restricted to loopback HTTP(S) origins. The public view keeps the deterministic scenario buttons and explains the backend requirement.

## Verification

**36 automated tests passed, 0 failed.** They include six dashboard tests and the existing AI, flood-plan, warning and page suites. The simulated dashboard test verifies hash navigation, marker colour changes without creating duplicates, popup content, and Chart.js dataset creation. Tests use the saved historical files and verify the three-way tie at 11 events.

The Bandon test verifies an illustrative above-P99 flow, zero sets, Standby, no assigned crew, an Area Manager flag, and unchanged live Sheet/input, forecast and plan objects. It also verifies that the scenario works on a public origin without making an OpenAI request. The Markdown test includes literal script tags, an image event handler and a javascript URL.

A local HTTP listener started successfully in Codex. Headless Edge exited before emitting a page DOM and reported Windows profile/encryption errors. Direct terminal requests to the two external library CDNs failed before HTTP. Live tile rendering, chart drawing, responsive layout and API behaviour require the browser checks in README.md. No API key was used for evidence or shared in test output. No deployment was performed.
