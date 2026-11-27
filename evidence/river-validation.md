# River Watch — neighbouring river grid cells

Reviewed 26 November 2026. The saved external Python run in [river_api_samples.json](../data/river_api_samples.json) started at 21:20 UTC on 26 November 2026. I checked its raw historical responses against [towns.json](../data/towns.json) and reproduced the three-day statistics. Matching forecast and history centres were reported for all eight original requests. All remain unvalidated as representations of the named rivers.

## Comparison

The original statistics are for 1–3 January 2020 UTC and are in **m³/s**. Coordinates are WGS84 latitude, longitude. N/S/E/W indicate neighbouring grid centres one 0.05° step away; diagonals add one step along each axis. The alternatives are requests, with no returned coordinates or discharge available in the Codex run.

| Town and river | Original returned cell | Original min / mean / max | Alternatives requested | Independent evidence and outstanding check | Status |
|---|---|---|---|---|---|
| Clonmel — Suir | 52.375000, −7.674988 | 28.99 / 30.43 / 32.19 | N/S/E/W | Gauge 16011 is on the Suir and has a published catchment of 2,143.7 km². Compare the model upstream area and daily discharge with this gauge. [EPA Research Report 203](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) · [OPW 16011](https://waterlevel.ie/0000016011/) | Unvalidated |
| **Fermoy — Blackwater** | 52.125000, −8.274994 | 0.20 / 0.21 / 0.22 | N/S/E/W and diagonals | The Fermoy weir report gives 1,750 km² upstream of gauge 18107, a mean of 47.4 m³/s, and a Q95 of 8.579 m³/s (flow exceeded about 95% of the time). This strongly flags the original cell. Check routing along the Munster Blackwater near Kent Bridge, including the northern neighbour at 52.175, −8.275. [Cork County Council engineering report](https://www.corkcoco.ie/sites/default/files/2022-06/engineering-technical-report.pdf) · [OPW 18107](https://waterlevel.ie/0000018107/) | Priority review; unvalidated |
| Mallow — Blackwater | 52.125000, −8.624985 | 14.74 / 15.29 / 16.06 | N/S/E/W | Gauge 18055 is at Mallow Railway Bridge. The reference network lists Killavullen 18003 on the same river downstream. Account for the intervening drainage before using Killavullen as a comparison. [OPW 18055](https://waterlevel.ie/0000018055/) · [Irish Hydrometric Reference Network v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) | Unvalidated |
| **Bandon — Bandon** | 51.725006, −8.724991 | 0.30 / 0.30 / 0.31 | N/S/E/W and diagonals | OPW documents flow records at Bandon 20001 and downstream Curranure 20002. A published study reports a long-term mean of 15.9 m³/s at Curranure. Inspect the route from Bandon Bridge to Curranure, including N at 51.775, −8.725 and NE at 51.775, −8.675, and account for intervening drainage and tidal influence. [OPW CFRAM report](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/SouthWestern_CFRAM/UoM_20/00_Inception/2201_REP_MM_Inception_Report_UoM_20_FINAL.pdf) · [Curranure study](https://onlinelibrary.wiley.com/doi/10.1002/hyp.70509) · [OPW 20001](https://waterlevel.ie/0000020001/) · [OPW 20002](https://waterlevel.ie/0000020002/) | Priority review; unvalidated |
| Enniscorthy — Slaney | 52.525000, −6.574997 | 13.62 / 14.25 / 15.03 | N/S/E/W | Scarawalsh 12001 is an upstream reference-flow station on the Slaney. Check comparable reach and discharge availability at Enniscorthy 12002. [Irish Hydrometric Reference Network v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) · [OPW 12001](https://waterlevel.ie/0000012001/) · [OPW 12002](https://waterlevel.ie/0000012002/) | Unvalidated |
| Ennis — Fergus | 52.825005, −8.974991 | 2.73 / 2.80 / 2.89 | N/S/E/W | OPW labels 27066 as Fergus Esty. EPA identifies upstream Ballycorey 27002 on the Fergus with 511.4 km² drainage. Check whether a rated Ballycorey series covers the dates and whether its upstream area matches the candidate reach. [EPA Research Report 203](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) · [OPW 27066](https://waterlevel.ie/0000027066/) · [OPW Hydro-Data](https://waterlevel.ie/hydro-data/) | Unvalidated |
| **Athlone — Shannon** | 53.425003, −7.924988 | 0.63 / 0.64 / 0.66 | N/S/E/W and diagonals | The Shannon study lists Athlone 26027 on the main river and records a rating equation and check flow gaugings. The West Offaly assessment describes estimating discharge over Athlone Weir from recorded levels. Trace the Lough Ree outlet through the weir, starting with the west and southwest probes at 53.425, −7.975 and 53.375, −7.975. Request a dated rated series for a numeric comparison. [OPW Shannon CFRAM](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/Shannon_CFRAM/UOM2526/00_Inception/2199_REP_Jacobs_120711_InceptionReport_UoM2526.pdf) · [West Offaly assessment](https://www.pleanala.ie/publicaccess/EIAR-NIS/303108/Planning%20Documents%20Volume%201%20%28Application%20Documentation%29/9%20Appendix%201-1%20to%20Screening%20for%20Appropriate%20Assessment%20and%20Natura%20Impact%20Statement.pdf) · [OPW 26027](https://waterlevel.ie/0000026027/) | Priority review; unvalidated |
| Carrick-on-Shannon — Shannon | 53.925003, −8.074997 | 23.55 / 24.25 / 25.24 | N/S/E/W | OPW identifies 26324 as a Shannon station. Jamestown 26085 and Drumsna 26089 are other Shannon stations. Establish reach comparability and confirm that a discharge series exists before comparing levels or flows. [OPW Shannon CFRAM](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/Shannon_CFRAM/UOM2526/00_Inception/2199_REP_Jacobs_120711_InceptionReport_UoM2526.pdf) · [OPW 26324](https://waterlevel.ie/0000026324/) | Unvalidated |

The gauge statistics show the scale of flow on the named rivers over longer periods. They are evidence for investigating the low model values, and the dates or reaches differ. No same-date gauge comparison or grid-to-channel match has been established. The exact tributary or routing error, if any, remains unknown.

## Run the comparison

```powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python .\scripts\validate_river_cells.py
```

The script reads the two input files and reuses their original historical samples. It queues eight neighbours each for Fermoy, Bandon and Athlone, and four for each remaining town. The current inputs produce 44 distinct new requested centres across three batches (16, 16 and 12), plus bounded retries only on selected HTTP errors. The API requests use `models=consolidated_v4`, `daily=river_discharge`, `cell_selection=nearest`, GMT dates and the same three dates as the original run. [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api)

The Terminal table and [river_cell_candidates.json](../data/river_cell_candidates.json) include the request and returned centres, great-circle distance from each town’s original crossing, and the mean, minimum and maximum of three valid daily values. The JSON keeps the batch URLs, timestamps, raw response bodies or errors, and flags repeated returned cells. The script replaces the candidate report on each completed run and returns a nonzero exit code if any candidate could not be retrieved or checked.

All three batches from Codex failed before HTTP with `<urlopen error [WinError 10013] An attempt was made to access a socket in a way forbidden by its access permissions>`. The current report therefore contains the eight real original samples and 44 attempted alternatives with unavailable results. A successful run outside Codex will populate the alternative results.

## How to decide whether a cell represents the named river

1. Plot each **returned** grid centre and inspect the channel, tributaries, lake outlets and confluences in [EPA river and catchment maps](https://gis.epa.ie/EPAMaps/). Inspect the version-matched [GloFAS auxiliary data](https://confluence.ecmwf.int/spaces/CEMS/pages/242067380/Auxiliary%2BData) for upstream area and trace the model drainage path. Save the map and the model and gauge drainage areas as evidence. A model centre can be displaced from the mapped channel.
2. In [OPW Hydro-Data](https://waterlevel.ie/hydro-data/) or [EPA HydroNet](https://epawebapp.epa.ie/hydronet/), look up the candidate gauges above and request quality-checked **daily mean discharge in m³/s** for 1–3 January 2020. Check the gauge catchment and reach before pairing records. Water level in metres is a separate quantity. [OPW daily discharge catalogue](https://data.gov.ie/dataset/hydrodata-discharge-complete-as-daily-data)
3. Record paired daily values, quality flags and differences. Where a gauge lacks suitable data, keep the comparison pending or document a comparable same-river station and the intervening drainage. Consider additional contrasting flow dates after the first screen.
4. Record the candidate supported by river routing, upstream area and discharge evidence. The script applies no ranking or automatic selection. Keep uncertain cells unvalidated and review the evidence before changing the crossing coordinates or choosing a model cell.


## Shortlist and gauge review — 26 November 2026

The successful external neighbouring-cell run supersedes the unavailable alternative results described above. All eight shortlisted means match the saved [candidate responses](../data/river_cell_candidates.json). The means below cover **1–3 January 2020 UTC**, not the full month. No quality-checked January gauge values were retrieved in this environment, so the gauge mean and model–gauge statistics remain pending. The script keeps all successful original and alternative cells for comparison.

**Provisional** means a usable model candidate and a credible gauge comparison route have been identified, with the reach match still pending. **Unresolved** means the available evidence also leaves a material uncertainty about the gauge or the river reach to use. **Supported** requires documented model routing, comparable upstream drainage area, and an independent discharge comparison. No location currently meets that standard.

| Town and river | Proposed returned WGS84 lat, lon | Gauge reference | Model mean (m³/s) | Matched gauge mean (m³/s) | Evidence and remaining limitation | Status |
|---|---|---|---:|---:|---|---|
| Clonmel — Suir | Original, 52.375000, −7.674988 | [16011 Clonmel](https://waterlevel.ie/0000016011/) | 30.43 | Pending | IHRN locates gauge at 52.351, −7.694 and lists a daily flow record from 1972. EPA reports 2,143.7 km². Trace the model reach east of town and check where its upstream area changes. [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) · [EPA report](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) | Provisional |
| Fermoy — Blackwater | N, 52.175003, −8.274994 | [18107 Fermoy Bridge D/S](https://waterlevel.ie/0000018107/) · [18003 Killavullen](https://waterlevel.ie/0000018003/) upstream | 25.93 | Pending | The weir report identifies the Munster Blackwater at 18107, with 1,750 km² upstream; the report includes gauge discharge statistics. IHRN locates Killavullen at 52.149, −8.515 and lists daily flow from 1972. Verify that the north cell routes along the main stem and compare the west alternative too. [Fermoy weir report](https://www.corkcoco.ie/sites/default/files/2022-06/engineering-technical-report.pdf) · [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) | Provisional |
| Mallow — Blackwater | Original, 52.125000, −8.624985 | [18055 Mallow Railway Bridge](https://waterlevel.ie/0000018055/) · [18003 Killavullen](https://waterlevel.ie/0000018003/) downstream | 15.29 | Pending | OPW lists Mallow Railway Bridge on the Munster Blackwater. The west cell is another plausible comparison. Confirm an available rated series and drainage area at 18055, or check the intervening reach and tributaries before using Killavullen. [OPW Blackwater station group](https://waterlevel.ie/group/19/) · [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) | Provisional |
| Bandon — Bandon | N, 51.775000, −8.724991 | [20001 Bandon](https://waterlevel.ie/0000020001/) · [20002 Curranure](https://waterlevel.ie/0000020002/) downstream | 8.17 | Pending | OPW documents long flow records at both stations. IHRN locates Curranure at 51.765, −8.682 with flow record starting in 1975. A published gauge study reports 424 km² there. Check the north, northeast and west cells against routing, the Bridewell confluence, and possible tidal effects at the town. [OPW Bandon study](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/SouthWestern_CFRAM/UoM_20/00_Inception/2201_REP_MM_Inception_Report_UoM_20_FINAL.pdf) · [Curranure gauge study](https://www.mdpi.com/2073-4441/11/7/1523) · [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) | Provisional |
| Enniscorthy — Slaney | Original, 52.525000, −6.574997 | [12002 Enniscorthy](https://waterlevel.ie/0000012002/) · [12001 Scarawalsh](https://waterlevel.ie/0000012001/) upstream | 14.25 | Pending | IHRN lists Scarawalsh on the Slaney at 52.548, −6.549 with daily flow from 1955. The OPW-hosted hydrology report gives 1,030.8 km². Compare the original and west cell and account for intervening inflows if using Scarawalsh. [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) · [Hydrology report](https://www.floodinfo.ie/frs/media/filer_public/0f/2c/0f2c4269-014c-444b-a0b5-7d9e232cfc14/hydrology_report_part_3_of_3.pdf) | Provisional |
| Ennis — Fergus | W, 52.825005, −9.024994 | [27066 Ennis Bridge](https://waterlevel.ie/0000027066/) · [27002 Ballycorey](https://waterlevel.ie/0000027002/) upstream | 12.54 | Pending | OPW labels Ennis Bridge Fergus Esty. IHRN puts Ballycorey at 52.870, −8.974 on the Fergus with flow from 1954. Published drainage areas differ (EPA 511.4 km² and OPW-hosted study 564.3 km²). Check catchment delineation and whether the west cell drains through the town. [OPW index](https://waterlevel.ie/) · [IHRN v2](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) · [EPA report](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) · [Hydrology report](https://www.floodinfo.ie/frs/media/filer_public/0f/2c/0f2c4269-014c-444b-a0b5-7d9e232cfc14/hydrology_report_part_3_of_3.pdf) | Unresolved |
| Athlone — Shannon | W, 53.425003, −7.974991 | [26027 Athlone](https://waterlevel.ie/0000026027/) | 95.53 | Pending | Hydrology report gives 4,600.7 km² at Athlone Weir and documents rated annual maxima. Trace the west and southwest cells against the Lough Ree outlet, lake routing and regulated weir. Verify a January daily rated series; annual maxima do not provide it. [Hydrology report](https://www.floodinfo.ie/frs/media/filer_public/0f/2c/0f2c4269-014c-444b-a0b5-7d9e232cfc14/hydrology_report_part_3_of_3.pdf) | Provisional |
| Carrick-on-Shannon — Shannon | Original, 53.925003, −8.074997 | [26324 Carrick-on-Shannon](https://waterlevel.ie/0000026324/) · [26085 Jamestown](https://waterlevel.ie/0000026085/) · [26089 Drumsna](https://waterlevel.ie/0000026089/) | 24.25 | Pending | OPW identifies the stations on the Shannon. The cited CFRAM inventory documents levels at 26324; a January rated discharge series and comparable catchment still need checking. Compare the original and west cells along the routed Shannon. [Shannon CFRAM report](https://s3-eu-west-1.amazonaws.com/docs.floodinfo.opw/floodinfo_docs/Shannon_CFRAM/UOM2526/00_Inception/2199_REP_Jacobs_120711_InceptionReport_UoM2526.pdf) | Unresolved |

Coordinates appear above where independently sourced for the gauges. Coordinates and drainage areas for other station IDs remain to be confirmed in the [OPW Hydrometric Network Station Details](https://data.gov.ie/dataset/opw-hydrometric-network-station-details), Hydro-Data station metadata or the EPA register. The model coordinates in the table are cell centres. Record each gauge coordinate and its catchment source separately when checking the reach. The published records above establish station identity or flow products for some gauges; they do not establish complete January 2020 coverage.

### Export gauge records and run the comparison

1. Open the linked gauge page, then follow **Full Record** to [OPW Hydro-Data](https://waterlevel.ie/hydro-data/) and search by the five-digit ID. Under the station time series, choose **daily mean discharge** in m³/s, set **1–31 January 2020**, and export CSV where offered. For EPA-operated records, locate the station in [EPA HydroNet](https://epawebapp.epa.ie/hydronet/) and select daily flow and the same dates. Use the available station metadata to check the river, coordinates, catchment, time basis and discharge product. The [OPW daily discharge catalogue](https://data.gov.ie/dataset/hydrodata-discharge-complete-as-daily-data) describes this product.
2. Keep the original export with its station ID, source, access date and quality flags. Create a working CSV named for the station ID, such as 16011.csv, with columns **date** and **discharge_m3s**. Use ISO dates (YYYY-MM-DD) and a decimal point. Use daily values on the matching UTC dates and leave rejected, flagged-as-unusable or missing values blank. Select gauge-derived discharge only. The archived **Observed_Flows.txt** in the [Maynooth University IHRN release](https://zenodo.org/records/14523764) is an alternative for listed stations where usable observations exist; export only the chosen station and date window. Keep a record of any gaps. Modelled and infilled products are distinct files and unsuitable for this independent comparison.
3. Save those working files in data/gauge_csv and run the comparison. Python 3.10 or newer is required. The script imports the gauge CSVs, batches distinct model cells for towns with usable gauge data, and compares only matching dates. It reports the number of paired days, means, their ratio, signed bias, mean absolute error, root mean square error, and daily correlation when both series vary and have at least three paired dates. Review the paired hydrographs and any missing dates before interpreting the metrics. A fallback gauge is a separate comparison, and its reach and drainage difference must be accounted for.
4. Overlay the actual returned cells and gauges in [EPA Maps](https://gis.epa.ie/EPAMaps/). Trace downstream connectivity and compare drainage areas against [GloFAS v4 auxiliary data](https://confluence.ecmwf.int/spaces/CEMS/pages/242067380/Auxiliary%2BData). Check the Suir, Munster Blackwater, Bandon, Slaney, Fergus and Shannon reaches for confluences, tides, lake outlets and weirs as applicable. The procedure keeps the original and other plausible cells available. No cell is promoted by the script.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
New-Item -ItemType Directory -Path .\data\gauge_csv -Force | Out-Null
# Save the prepared station-ID CSV files into data\gauge_csv.
python .\scripts\validate_against_gauges.py --gauge-dir .\data\gauge_csv
python .\scripts\validate_against_gauges.py --coverage --start-date 2016-01-01 --end-date 2025-12-31
~~~

OPW Hydro-Data and EPA HydroNet opened as web applications without exposing the requested rows in the web tool. The OPW catalogue fetch returned HTTP 429 and the IHRN observed-file preview was inaccessible. No independent January values were available for this comparison. OPW data are CC BY 4.0; credit the Office of Public Works and waterlevel.ie and reference its [disclaimer](https://waterlevel.ie/disclaimer/). EPA use is subject to the [HydroNet conditions](https://www.epa.ie/our-services/monitoring--assessment/freshwater--marine/rivers/water-level-and-flow-data/). Cite the IHRN creators and source record if using their archived observations. Credit Open-Meteo and Copernicus CEMS GloFAS for the model data.

### Proposed historical period, 1 January 2016 to 31 December 2025

**Complete Open-Meteo consolidated_v4 coverage is unconfirmed.** Copernicus lists a longer upstream reanalysis archive, but that does not establish Open-Meteo's served coverage. An Open-Meteo maintainer reported loading data through May 2025 at the time of the update. The general Flood API documentation also describes a seamless series that can include forecast output. Use the explicit consolidated model for the check. [Copernicus historical catalogue](https://ewds.climate.copernicus.eu/datasets/cems-glofas-historical?tab=overview) · [Open-Meteo maintainer update](https://github.com/open-meteo/open-meteo/discussions/1454) · [Flood API documentation](https://open-meteo.com/en/docs/flood-api)

The script's coverage option requests 1–3 January 2016 and 29–31 December 2025 for all eight shortlisted cells, checking dates, returned centres, units and non-null values. Both requests failed from Codex before HTTP with **WinError 10013** (socket access forbidden). A missing boundary would rule out full coverage for that cell. Both boundaries passing would still leave interior gaps untested. Verify continuity when the full download is authorised. No ten-year dataset was downloaded.


## Revised coverage window and automated IHRN preparation

### Historical coverage

The project author ran the original boundary check outside Codex and reported the following results for **all eight shortlisted cells**, using Open-Meteo's explicit consolidated_v4 model.

| Proposed period | First boundary | Last boundary | Result |
|---|---|---|---|
| 1 Jan 2016 to 31 Dec 2025 | 1–3 Jan 2016: 3/3 valid per cell | 29–31 Dec 2025: 0/3 valid per cell | The requested 2016–2025 period failed the final boundary check. |
| 1 Jan 2015 to 31 Dec 2024 | 1–3 Jan 2015: pending external run | 29–31 Dec 2024: pending external run | Both Codex requests failed before receiving HTTP with WinError 10013 (socket access forbidden). |

The December 2025 result shows that the tested responses did not provide usable daily values. It does not identify a cause. Possibilities include Open-Meteo's imported consolidated series ending before those dates, a lag in mirroring or publishing the upstream archive, or a gap in the served data. The maintainer's earlier report of data loaded through May 2025 makes a cutoff plausible, but that report describes the archive at the time of the update. Open-Meteo's general seamless-model date range includes other data products and cannot confirm explicit consolidated_v4 coverage. Inspect raw response dates and values to distinguish null discharge from a malformed or mismatched response. [Open-Meteo maintainer update](https://github.com/open-meteo/open-meteo/discussions/1454) · [Flood API documentation](https://open-meteo.com/en/docs/flood-api)

Test the revised period from PowerShell. The script derives the first and last three days from the two inclusive dates. The boundary check requires a period of at least six days. Passing the check would still leave interior coverage to verify.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
python .\scripts\validate_against_gauges.py --coverage --start-date 2015-01-01 --end-date 2024-12-31
~~~

### Observed gauge discharge preparation

The [Irish Hydrometric Reference Network v2 paper](https://rmets.onlinelibrary.wiley.com/doi/10.1002/gdj3.70075) describes tab-delimited text data with daily observed flows for 51 stations, from each station's start date through 2022, with gaps in the observations. The [Zenodo record](https://zenodo.org/records/14523764) publishes Observed_Flows.txt (11.1 MB) with MD5 49f07b7c9452c255dc6f5b0ffb9ba0a5. The [PANGAEA catalogue](https://doi.pangaea.de/10.1594/PANGAEA.974332?format=html) lists the same checksum, station numbers as identifiers, and Windows-1252 as the file encoding. It identifies the observed, modelled and infilled files separately.

The paper's station roster identifies Clonmel (16011), Killavullen (18003), Curranure (20002), Scarawalsh (12001) and Ballycorey (27002) among the gauges referenced in this document. This establishes roster membership. Actual January observation counts and gaps require reading the file. Codex received HTTP 429 on the Zenodo record fetch, a connection failure from curl when probing the download, and a cache miss on the archived copy. The raw header and missing-value encoding could not be inspected here. Pandas was also unavailable in the local Python environment. No station CSVs were generated in Codex.

Download **Observed_Flows.txt** from the Zenodo Files list and keep it unchanged. The commands below save the exact file bytes into your Downloads folder, verify the download in the preparation script, and generate the January 2020 CSVs. The pip command installs a Pandas version with ISO 8601 parsing support. The final command is optional and uses the prepared CSVs to compare model and gauge values.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
$riverWatchObservedFile = Join-Path $env:USERPROFILE 'Downloads\Observed_Flows.txt'
if (-not (Test-Path -LiteralPath $riverWatchObservedFile)) {
    curl.exe --fail --location --output "$riverWatchObservedFile" "https://zenodo.org/records/14523764/files/Observed_Flows.txt?download=1"
}
python -m pip install "pandas>=2.0"
python .\scripts\prepare_gauge_data.py "$riverWatchObservedFile"
python .\scripts\validate_against_gauges.py --gauge-dir .\data\gauge_csv
~~~

The preparation script reads station IDs from the OPW links in this document. Pandas reads the tab-separated text and recognises station-ID columns or a station/date/discharge table. It selects 1–31 January 2020, normalises numeric station IDs to five digits and writes one CSV per station with usable observations. The initial assumption about the source unit was corrected after inspecting the actual file. See the conversion and completed extraction below. Duplicate dates for a station raise an error. Missing dates, dates without an observation, non-numeric entries and non-finite or negative flows remain blank. No data are interpolated. The script prints which referenced stations are absent and each present station's usable count and missing dates. Existing station CSVs are preserved by default, with an explicit --overwrite option. If a source layout or dates cannot be recognised, the script reports an error.

Attribution for the resulting CSVs: Paul O’Connor, Conor Murphy and Niamh Cahill, Maynooth University, Irish Hydrometric Reference Network v2, **Observed_Flows.txt**, [Zenodo DOI 10.5281/zenodo.14523764](https://doi.org/10.5281/zenodo.14523764). The matching [PANGAEA release](https://doi.pangaea.de/10.1594/PANGAEA.974332) lists CC BY 4.0. The River Watch CSVs are January 2020 extracts from the published observed file. Availability of a station series does not establish that a model grid cell represents the same reach.


## Confirmed boundaries and corrected IHRN conversion — 26 November 2026

The project author reported **3/3 valid values at both boundaries for all eight shortlisted cells** using consolidated_v4: 1–3 January 2015 and 29–31 December 2024. This confirms the boundary spot-check for the proposed ten calendar years. Interior continuity remains untested. The previous 2016–2025 run returned 3/3 at its first boundary and 0/3 at its last boundary for every cell.

### Actual source layout and conversion

The downloaded Observed_Flows.txt matched the published checksum. Inspection found 25,933 daily rows from 1 January 1952 to 31 December 2022. The header and every row contain exactly 52 **tab-separated** fields: Date, then 51 station columns with labels such as 16011 Q[mm/day]. Missing runoff is represented by an empty field between tabs or by empty trailing fields. An inspection of the whole file found 446,663 empty observation fields and no nonnumeric observations other than blanks. [Zenodo source](https://zenodo.org/records/14523764)

Pandas reads tabs as the delimiter, retains the empty fields as missing, parses Date as day/month/year using %d/%m/%Y, and selects 1–31 January 2020. The station number is taken from the header and padded to five digits where needed. Each observed runoff depth is converted to discharge using **runoff_mm_day × catchment_area_km2 ÷ 86.4**. One mm per day over one km² is 1,000 m³ per day, so dividing by the seconds per day gives the conversion factor. The original text file is kept intact. No missing observations are filled.

I used the station-specific drainage areas in the station characteristics table of [EPA Research Report 203](https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf) consistently for these extracts. Report 203 lists station 20002 as Curragheen, while IHRN calls that ID Curranure. The exact drainage areas used to normalise the IHRN source series were not independently confirmed, so the converted values inherit uncertainty from the published catchment areas used here. For Ballycorey, the alternative 564.3 km² shown in the [OPW-hosted hydrology report](https://www.floodinfo.ie/frs/media/filer_public/0f/2c/0f2c4269-014c-444b-a0b5-7d9e232cfc14/hydrology_report_part_3_of_3.pdf) would give approximately 10.3% higher converted flows. Keep this difference in view if using Ballycorey for a model comparison.

| Station ID and name | Relevant town(s) | EPA area used (km²) | Usable January dates | Missing dates |
|---|---|---:|---:|---|
| 12001 Scarawalsh | Enniscorthy | 1,030.8 | 25/31 | 18–23 January |
| 16011 Clonmel | Clonmel | 2,143.7 | 31/31 | None |
| 18003 Killavullen | Fermoy and Mallow | 1,266.7 | 31/31 | None |
| 20002 Curranure | Bandon | 423.7 | 31/31 | None |
| 27002 Ballycorey | Ennis | 511.4 | 31/31 | None |

Nine documented IDs are absent from this source: 12002, 18055, 18107, 20001, 26027, 26085, 26089, 26324 and 27066. That leaves no documented comparison gauge in this file for Athlone or Carrick-on-Shannon. If a referenced station is present in a future extraction but has no verified catchment area, the script reports it and skips exporting it. Presence of a gauge in the file does not establish a model-cell match. All river-cell decisions remain at their previous provisional or unresolved status.

The generated files in data/gauge_csv contain date and discharge_m3s, with 31 rows per file and the six Scarawalsh gaps retained as blank discharge cells. Re-run from PowerShell with the original download. Existing station CSVs are preserved by default. Use --overwrite when deliberately regenerating them from this same source.

~~~powershell
Set-Location -LiteralPath "$env:USERPROFILE\Documents\river-watch"
$riverWatchObservedFile = Join-Path $env:USERPROFILE 'Downloads\Observed_Flows.txt'
python .\scripts\prepare_gauge_data.py "$riverWatchObservedFile"
~~~

Source attribution: Paul O’Connor, Conor Murphy and Niamh Cahill, Maynooth University, IHRN v2, Observed_Flows.txt, [Zenodo DOI 10.5281/zenodo.14523764](https://doi.org/10.5281/zenodo.14523764). The matching [PANGAEA release](https://doi.pangaea.de/10.1594/PANGAEA.974332) lists CC BY 4.0. The working CSVs are date-filtered, unit-converted extracts.



## Preliminary assessment for the academic prototype — 27 November 2026

The table records the project author's January 2020 comparisons at the proposed cells. Means are in m³/s and correlation is Pearson r. Original crossing coordinates are retained in requested_coordinates in data/towns.json. The proposed model cell centres are stored separately in model_grid_coordinates. The assessments are provisional pending geographic reach and catchment checks.

| Town | Model cell latitude, longitude | Model mean | Gauge mean | Correlation | Gauge and reach limitation |
|---|---|---:|---:|---:|---|
| Clonmel | 52.375000, −7.674988 | 34.44 | 76.58 | 0.94 | Clonmel 16011 on the Suir. Confirm the model reach and contributing area. |
| Fermoy | 52.175003, −8.274994 | 31.87 | 45.24 | 0.76 | Killavullen 18003 is upstream on the Blackwater. |
| Mallow | 52.125000, −8.624985 | 19.37 | 45.24 | 0.78 | Killavullen 18003 is downstream. The same gauge is used for both Blackwater comparisons. |
| Bandon | 51.775000, −8.724991 | 9.66 | 24.89 | 0.71 | Curranure 20002 is downstream. Check the Bridewell confluence and drainage differences. |
| Enniscorthy | 52.525000, −6.574997 | 15.48 | 27.33 | 0.91 | Scarawalsh 12001 is upstream. Its January observations have six missing dates. |
| Ennis | 52.825005, −9.024994 | 15.70 | 15.06 | 0.58 | Ballycorey 27002 is upstream, with conflicting published drainage areas. Confirm connectivity to the town reach. |
| Athlone | 53.425003, −7.974991 | — | — | — | No usable independent gauge observations in this comparison. Lake and weir routing remain to be checked. |
| Carrick-on-Shannon | 53.925003, −8.074997 | — | — | — | No usable independent gauge observations in this comparison. Main-stem routing remains to be checked. |

Model means are lower at five of the six compared towns. Ennis is slightly higher. Positive correlations show some shared daily movement but do not resolve the differences in flow magnitude or prove a river match. Gauge series were converted from runoff depth using published station drainage areas. The areas used to normalise the original IHRN series have not been confirmed, and the alternative Ballycorey area would raise the converted gauge discharge by about 10.3%. The different reaches, contributing areas and conversion uncertainty limit interpretation. No bias correction was applied to the historical baseline.

### Historical collection and the Area Manager's question

The project author's boundary check returned three valid values at both ends of 2015–2024 for all eight cells. The full build checks the 3,653 daily slots per town, including leap days, using [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) consolidated_v4 reanalysis (Copernicus CEMS GloFAS, supplied by Open-Meteo under CC BY 4.0). Calls use GMT dates, nearest selection and river_discharge in m³/s. Each of the ten calendar years is a batch of eight cells. January–March 2025 is a separate batch and contributes only to winter analysis. The JSON summary records actual response timestamps, URLs and integrity checks. Successful full batches are cached locally.

For each town, the 2015–2024 analysis uses Pandas' linear quantiles at 0.95 and 0.99. Clonmel's P99 is independently recomputed by sorting the available values and interpolating at index (n−1) × 0.99. The script checks agreement without rounding. An incomplete baseline is flagged and cannot set a Rule 8 threshold. Empty cells in the daily CSVs are missing rather than zero.

For Rule 8, a town's event starts on the first day at or above its own baseline P99 and continues across qualifying consecutive days, including across calendar-year boundaries within a winter. The analysis covers nine winters from 2016/17 to 2024/25, each from 1 October to 31 March. Missing dates break runs and are listed. The complete winter counts, first and last four totals, and tied ranking are only reported where the required data are complete. If January–March 2025 is unavailable, the final winter, applicable totals and nine-winter ranking are unavailable. Observed segments can still be shown with missing days flagged. The middle winter 2020/21 is excluded from the first-vs-last-four comparison. Flow frequency alone cannot determine flood damage or the need for permanent defences.

The Codex live build failed before HTTP at the first request with WinError 10013 (socket access forbidden). The dated historical observations, real Clonmel P99 check and winter ranking will be produced by the external run. The six unit tests cover percentile interpolation, missing and invalid flows, duplicate dates, winter boundaries, consecutive days, incomplete winters and ranking ties.
