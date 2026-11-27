# River Watch CA2 Task 1 — River data sources

Sources reviewed and live requests attempted on **26 November 2026**. The crossing coordinates have published sources. All eight model river matches remain unvalidated. The initial Codex requests failed, and the project author later confirmed both Clonmel requests in a browser.

## Source register

| Publisher and source | Licence or attribution | Fields and use | Limitations |
|---|---|---|---|
| Open-Meteo, [Flood API](https://open-meteo.com/en/docs/flood-api) and [OpenAPI specification](https://github.com/open-meteo/open-meteo/blob/main/openapi/flood.yml) | [CC BY 4.0 data licence](https://open-meteo.com/en/license). Credit Open-Meteo and Copernicus CEMS GloFAS. The free API access terms cover non-commercial use. | Requested latitude, longitude, model and dates. Expected response fields are returned latitude and longitude, `daily.time`, `daily.river_discharge` and `daily_units.river_discharge`. | Live forecasts and historical reanalysis are model outputs. Actual response, coverage and units could not be checked. |
| European Commission Joint Research Centre, Copernicus Emergency Management Service GloFAS, [historical data](https://ewds.climate.copernicus.eu/datasets/cems-glofas-historical?tab=overview), [forecasts](https://ewds.climate.copernicus.eu/datasets/cems-glofas-forecast?tab=overview) and [auxiliary data](https://confluence.ecmwf.int/spaces/CEMS/pages/242067380/Auxiliary%2BData) | CEMS-FLOODS dataset licence linked on the Copernicus catalogue. Credit Copernicus CEMS GloFAS. | Model provenance, daily discharge and version-specific upstream area. | The underlying catalogue and Open-Meteo may serve different versions or date ranges. No auxiliary grids were downloaded. |
| Government of Ireland, Department of Housing, Local Government and Heritage, [National Inventory of Architectural Heritage](https://data.gov.ie/dataset/national-inventory-of-architectural-heritage-niah-national-dataset) | Copyright Government of Ireland, CC BY 4.0. Coordinates transformed and rounded for API requests. | Bridge/causeway name, named river and published Irish Grid easting/northing for seven locations. | Inventory location represents the crossing structure. Individual points may lie near the centreline or on part of the structure. |
| Geograph contributor Dillys Dad, [Bridge into Carrick On Shannon](https://www.geograph.org.uk/photo/8106427), alongside the [NIAH bridge record](https://www.buildingsofireland.ie/buildings-search/building/30813001/carrick-on-shannon-bridge-townparks-county-leitrim) and [river and bridge photo record](https://www.geograph.org.uk/photo/2730336) | Credit the Geograph contributor and original record for the published coordinate. No photographs reproduced. | Published WGS84 point for the bridge and evidence that it crosses the Shannon. | The point is a location attached to the Geograph record. It is a candidate API request point. |
| Office of Public Works, [station index](https://waterlevel.ie/), [station coordinates](https://data.gov.ie/dataset/opw-hydrometric-network-station-details) and [daily mean discharge catalogue](https://data.gov.ie/en_GB/dataset/hydrodata-discharge-complete-as-daily-data/resource/cbfe5ff0-49c8-46bc-bf00-93d03243b4ac) | CC BY 4.0. Credit the Office of Public Works and waterlevel.ie, and reference the [OPW disclaimer](https://waterlevel.ie/disclaimer/) when reusing its data. [OPW API and attribution guidance](https://waterlevel.ie/page/api/) | Station identifiers and waterbody names. Daily mean discharge in m³/s and quality information are the intended comparison data where available. | The live station pages primarily show water level in metres. Daily discharge availability for the sample dates is pending. |
| Environmental Protection Agency, [HydroNet](https://www.epa.ie/our-services/monitoring--assessment/freshwater--marine/rivers/water-level-and-flow-data/) and [Research Report 203](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) | HydroNet use is subject to its conditions. The EPA [Water Levels and Flow dataset](https://gis.epa.ie/geonetwork/srv/api/records/c85037f3-fa9b-4b2e-976b-cbe5763fe729) is CC BY 4.0. The report is cited for a station fact. | Alternative gauge records and a published catchment area of 2,143.7 km² for Clonmel station 16011. | Catchment area is a check on river-network matching. It does not provide a same-day comparison of discharge. |

## Coordinates and available evidence

The first seven request coordinates were converted from the local Irish Grid (TM75, EPSG:29903) to WGS84 longitude and latitude using the [published transformation parameters](https://epsg.io/29903). Original easting and northing values are in `data/towns.json`. The Carrick-on-Shannon request uses the WGS84 point published by Geograph. County names follow the town-side records and OPW station index.

| Town | River | Requested WGS84 (lat, lon) | Crossing source | OPW station | Sample discharge (m³/s) | Model validation |
|---|---|---|---|---|---|---|
| Clonmel | Suir | 52.3517, -7.69485 | [Gashouse Bridge](https://www.buildingsofireland.ie/buildings-search/building/22118007/gashouse-bridge-waterford-road-burgagery-lands-west-clonmel-tipperary-south) | [16011](https://waterlevel.ie/0000016011/) | Unavailable | Unvalidated |
| Fermoy | Blackwater | 52.13905, -8.27547 | [Kent Bridge](https://www.buildingsofireland.ie/buildings-search/building/20821054/fermoy-bridge-fermoy-county-cork) | [18107](https://waterlevel.ie/0000018107/) | Unavailable | Unvalidated |
| Mallow | Blackwater | 52.13272, -8.64119 | [Mallow Bridge](https://www.buildingsofireland.ie/buildings-search/building/20816010/mallow-bridge-bridge-street-mallow-mallow-cork) | [18055](https://waterlevel.ie/0000018055/) | Unavailable | Unvalidated |
| Bandon | Bandon | 51.74622, -8.73525 | [Bandon Bridge](https://www.buildingsofireland.ie/buildings-search/building/20844063/bandon-bridge-coolfadda-bandon-co-cork) | [20001](https://waterlevel.ie/0000020001/) | Unavailable | Unvalidated |
| Enniscorthy | Slaney | 52.50223, -6.56611 | [Enniscorthy Bridge](https://www.buildingsofireland.ie/buildings-search/building/15603154/enniscorthy-bridge-enniscorthy-enniscorthy-wexford) | [12002](https://waterlevel.ie/0000012002/) | Unavailable | Unvalidated |
| Ennis | Fergus | 52.84649, -8.98928 | [Mill Road causeway](https://www.buildingsofireland.ie/buildings-search/building/20004025/mill-road-lifford-ennis-clare) | [27066](https://waterlevel.ie/0000027066/) | Unavailable | Unvalidated |
| Athlone | Shannon | 53.42375, -7.94186 | [Town Bridge](https://www.buildingsofireland.ie/buildings-search/building/15000010/town-bridge-athlone-and-bigmeadow-athlone-co-westmeath) | [26027](https://waterlevel.ie/0000026027/) | Unavailable | Unvalidated |
| Carrick-on-Shannon | Shannon | 53.94302, -8.09592 | [Carrick Bridge](https://www.geograph.org.uk/photo/8106427) | [26324](https://waterlevel.ie/0000026324/) | Unavailable | Unvalidated |

The OPW lists Ennis Bridge under Fergus Esty. The Ennis query uses the documented Mill Road causeway crossing on the Fergus. For Bandon, the OPW identifies the Bridewell confluence immediately downstream of the bridge and notes tidal effects in the estuary. For the Shannon sites, lake routing and weirs should be considered when comparing model cells to gauges. [OPW station index](https://waterlevel.ie/), [Bandon Flood Relief Scheme](https://www.gov.ie/en/office-of-public-works/publications/bandon-flood-relief-scheme/), [Shannon flood risk assessment](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/Shannon_CFRAM/UOM2526/00_Inception/2199_REP_Jacobs_120711_InceptionReport_UoM2526.pdf)

## Forecast and historical requests

Both use `GET https://flood-api.open-meteo.com/v1/flood`. Supply WGS84 `latitude` and `longitude`, `daily=river_discharge` (m³/s), `timezone=GMT` to preserve UTC model dates, and explicit `cell_selection=nearest`. Give the forecast a short horizon using `models=forecast_v4&forecast_days=3`. For reanalysis, select `models=consolidated_v4` and use ISO `start_date` and `end_date` instead of a rolling forecast horizon. `past_days` is a relative lookback and the default seamless model blends data products. Verify dates, nulls, units and model coverage before choosing ten full calendar years. [Open-Meteo documentation](https://open-meteo.com/en/docs/flood-api), [OpenAPI specification](https://github.com/open-meteo/open-meteo/blob/main/openapi/flood.yml)

The site describes selecting the largest river in the vicinity, but explicitly warns that the roughly 5 km resolution can select the wrong river. Setting `nearest` requests the nearest grid cell. The response coordinates are the centre of the grid cell and do not include a river name. Plot the returned cell against the named channel and check the **GloFAS v4 upstream area and routing** against the known gauge catchment, including the direction of flow at nearby confluences. Where a neighbouring cell fits the channel better, record the alternative request and the reason. Matching the map point alone is insufficient. [Open-Meteo documentation](https://open-meteo.com/en/docs/flood-api), [GloFAS auxiliary data](https://confluence.ecmwf.int/spaces/CEMS/pages/242067380/Auxiliary%2BData)

## Connection test and manual reproduction

The two eight-location requests failed with curl exit code 7. The forecast command took 30 ms and the historical command 35 ms before the connection failure. The web tool reported the API URLs were inaccessible. The OPW GeoJSON request also failed with curl exit code 7. An HTTP response was never received from either data endpoint during the terminal tests.

```text
curl: (7) Failed to connect to flood-api.open-meteo.com:443 after 30 ms: Could not connect to server
curl: (7) Failed to connect to flood-api.open-meteo.com:443 after 35 ms: Could not connect to server
curl: (7) Failed to connect to waterlevel.ie:443 after 61 ms: Could not connect to server
```

Run these PowerShell commands outside Codex. Both requests use the town order shown above and ask for three days per town.

```powershell
curl.exe --fail-with-body --silent --show-error "https://flood-api.open-meteo.com/v1/flood?latitude=52.3517,52.13905,52.13272,51.74622,52.50223,52.84649,53.42375,53.94302&longitude=-7.69485,-8.27547,-8.64119,-8.73525,-6.56611,-8.98928,-7.94186,-8.09592&daily=river_discharge&timezone=GMT&cell_selection=nearest&models=forecast_v4&forecast_days=3"
curl.exe --fail-with-body --silent --show-error "https://flood-api.open-meteo.com/v1/flood?latitude=52.3517,52.13905,52.13272,51.74622,52.50223,52.84649,53.42375,53.94302&longitude=-7.69485,-8.27547,-8.64119,-8.73525,-6.56611,-8.98928,-7.94186,-8.09592&daily=river_discharge&timezone=GMT&cell_selection=nearest&models=consolidated_v4&start_date=2020-01-01&end_date=2020-01-03"
```

Use the [OPW Hydro-Data portal](https://waterlevel.ie/hydro-data/) or [EPA HydroNet](https://epawebapp.epa.ie/hydronet/) to look for **daily mean discharge** in m³/s for 1–3 January 2020 using the station IDs above. Check quality flags, use matching UTC dates and compare only after confirming the gauge and model cell represent comparable reaches. A discharge derived from a local rating curve is based on gauge observations. A stage reading in metres is a different measurement. No same-date numeric comparison is available here because the model samples were inaccessible.

## Suitability for the assignment

GloFAS historical discharge is a modelled reanalysis. ERA5 weather inputs drive the LISFLOOD hydrological model, which estimates daily river flow. It can support a ten-year **modelled** baseline and historical comparisons if the assignment permits simulated data, each river cell is matched, and the chosen years actually have complete coverage. If the assignment requires observations, look for quality-checked gauge-derived discharge from OPW or EPA and check the years available for each station. [Copernicus reanalysis](https://ewds.climate.copernicus.eu/datasets/cems-glofas-historical?tab=overview), [OPW hydrometric data](https://www.gov.ie/en/office-of-public-works/publications/hydrometric-and-hydrological-data/)

## Manual browser test supplied by the project author

The project author successfully opened both Open-Meteo request variants in a browser for the Clonmel candidate. This resolves the earlier connectivity question for that browser. The terminal failures above describe the earlier Codex environment, and no raw browser response or retrieval timestamp was supplied.

- Requested WGS84 coordinates: **52.35170, −7.69485**.
- Reported returned WGS84 coordinates: **52.375, −7.674988**, approximately **2.92 km** from the request. The browser evidence supplied one coordinate pair without separate coordinates for each model.
- [Three-day forecast request](https://flood-api.open-meteo.com/v1/flood?latitude=52.35170&longitude=-7.69485&daily=river_discharge&timezone=GMT&cell_selection=nearest&models=forecast_v4&forecast_days=3) and [fixed-date reanalysis request](https://flood-api.open-meteo.com/v1/flood?latitude=52.35170&longitude=-7.69485&daily=river_discharge&timezone=GMT&cell_selection=nearest&models=consolidated_v4&start_date=2020-01-01&end_date=2020-01-03). The forecast link moves forward with the current UTC date.

| Model | UTC date | Reported discharge (m³/s) |
|---|---|---:|
| forecast_v4 | 26 November 2026 | 29.13 |
| forecast_v4 | 27 November 2026 | 29.13 |
| forecast_v4 | 28 November 2026 | 29.83 |
| consolidated_v4 | 1 January 2020 | 32.19 |
| consolidated_v4 | 2 January 2020 | 30.12 |
| consolidated_v4 | 3 January 2020 | 28.99 |

The reported three-day forecast maximum is **29.83 m³/s**. Clonmel's model cell remains unvalidated against the Suir network and gauge discharge.

## Run the eight-town sample check

Run these commands in PowerShell outside Codex with Python 3 available.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python .\scripts\test_river_api.py
~~~

The script uses the Python standard library. It reads the candidate coordinates from the town file, fetches both models for each town, and prints dates, units, daily values, the forecast maximum, and the coordinates and distances. The forecast covers the UTC day on which the run starts and the next two days. Grid centres are treated as matching within 0.00001° per axis. Distances are straight-line great-circle distances. A missing day or unexpected unit leaves the three-day maximum unavailable.

The script writes the original response bodies, source URLs, timestamps and checks to data/river_api_samples.json. It replaces that file on each completed run and also records individual request failures. A nonzero exit code means at least one request or check had an error. Save a separate copy of the report if you want to retain an earlier run.

The Python Clonmel reanalysis probe from Codex failed before receiving HTTP with WinError 10013: An attempt was made to access a socket in a way forbidden by its access permissions.

## Independently validate the selected cells

1. In the saved sample report, inspect both returned grid centres. Trace each through the [GloFAS v4 upstream-area and routing data](https://confluence.ecmwf.int/spaces/CEMS/pages/242067380/Auxiliary%2BData) and the river layer in [EPA Maps](https://gis.epa.ie/EPAMaps/). Confirm the main channel and upstream drainage area. Treat different forecast and historical centres as separate candidates.
2. Look up each candidate in [OPW Hydro-Data](https://waterlevel.ie/hydro-data/) or [EPA HydroNet](https://epawebapp.epa.ie/hydronet/). Check the waterbody, location, drainage area, daily discharge availability and quality flags before choosing the gauge. An upstream or downstream fallback requires a documented reach and catchment check.
3. Compare the historical model against quality-checked **daily mean discharge in m³/s** on the same UTC dates, starting with 1–3 January 2020. Record the paired values, quality flags, gaps and differences. If only stage in metres is available, leave the comparison pending or find a suitable same-river discharge gauge. Compare forecasts with gauge discharge after their valid dates.
4. Keep the river cell unvalidated until the mapped reach and upstream area support the intended river and the independent comparison has been documented. Three days are an initial check. A longer comparison across varied flow conditions is needed to assess accuracy.

| Town and river | Candidate gauge | What to check |
|---|---|---|
| Clonmel — Suir | [16011 Clonmel](https://waterlevel.ie/0000016011/) | Compare upstream area with the published 2,143.7 km² and verify the Suir reach. |
| Fermoy — Blackwater | [18107 Fermoy Bridge D/S](https://waterlevel.ie/0000018107/) | Check the Munster Blackwater main channel and which tributaries lie between the cell and gauge. |
| Mallow — Blackwater | [18055 Mallow Railway Bridge](https://waterlevel.ie/0000018055/) | Check the catchment at the railway gauge relative to the candidate crossing. |
| Bandon — Bandon | [20001 Bandon](https://waterlevel.ie/0000020001/) | Check the Bridewell confluence and whether tidal effects limit the gauge comparison. |
| Enniscorthy — Slaney | [12002 Enniscorthy](https://waterlevel.ie/0000012002/), [12001 Scarawalsh](https://waterlevel.ie/0000012001/) upstream candidate | Confirm discharge availability and account for the intervening drainage area if using Scarawalsh. |
| Ennis — Fergus | [27066 Ennis Bridge](https://waterlevel.ie/0000027066/) | The index labels this gauge Fergus Esty. Check tidal influence and seek a comparable non-tidal Fergus discharge gauge if needed. |
| Athlone — Shannon | [26027 Athlone](https://waterlevel.ie/0000026027/) | Check the outlet from Lough Ree and the effect of the weir on gauge comparability. |
| Carrick-on-Shannon — Shannon | [26324 Carrick-On-Shannon](https://waterlevel.ie/0000026324/) | Check the Shannon main stem, nearby junctions and whether a rated flow series is available. |



## Met Éireann land weather warnings — 27 November 2026

**Publisher:** Met Éireann, Ireland's national meteorological service. **Source:** [Ireland warning JSON](https://www.met.ie/Open_Data/json/warning_IRELAND.json). **Documentation:** [Met Éireann warning RSS/CAP/JSON specification, JSON section and county codes](https://www.met.ie/Open_Data/Warnings/Met_Eireann_Warning_description_June2020.pdf). The [official data.gov.ie resource](https://data.gov.ie/dataset/weather-warnings/resource/13a97772-b3bc-4535-b490-d72a2ba0ca96?inner_span=True) lists the same feed.

The specification defines a JSON array of warning objects. A successful empty array represents an empty warning feed. River Watch reads level and type, regions (FIPS county or EMMA marine codes), headline, description, onset and expiry. It keeps the publisher text and the original time strings and records a UTC browser retrieval timestamp. A warning is active from onset inclusive until expiry exclusive. Future warnings appear separately. Meteorological advisories and marine-only alerts are outside the land-warning table. Nationwide warnings use the documented all-county region list, and explicit nationwide region labels are also recognised. Unrecognised warning regions or malformed land records cause an unavailable or stale state.

| Town | Met Éireann county codes |
|---|---|
| Clonmel | EI26 Tipperary |
| Fermoy, Mallow and Bandon | EI04 Cork |
| Enniscorthy | EI30 Wexford |
| Ennis | EI03 Clare |
| Athlone | EI29 Westmeath and EI24 Roscommon |
| Carrick-on-Shannon | EI14 Leitrim and EI24 Roscommon |

**Attribution and licence:** Met Éireann is credited in the interface. Its [custom open-data terms](https://data.gov.ie/dataset/weather-warnings) require the warnings to stay up to date, expired warnings to be removed, and material fields such as validity, geography, level, headline and description to be preserved. River Watch polls every minute and evaluates validity against the clock while the page is open. Snapshots become stale on refresh failure or after five minutes without a successful retrieval. This integration applies to the county-based schema. The catalogue also advertises an upcoming warning-system upgrade. Recheck the feed contract if the publisher changes to local areas or a different schema.

**Validation evidence:** The web tool reached the official endpoint as application/json, but the retrievable view provided no warning records or response headers to verify. The terminal check with a localhost Origin failed before HTTP with curl exit 7, Could not connect to www.met.ie:443. Current warnings and actual browser CORS behaviour remain unverified. Eight Node tests with simulated inputs passed for the documented mapping, nationwide and multiple county coverage, severity, validity boundaries, future warnings, empty and malformed payloads, stale data and HTTP failures. Follow the README for the external live check and the owner-operated relay option if needed.
