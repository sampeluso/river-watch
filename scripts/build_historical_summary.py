"""Build River Watch's historical discharge baseline and Rule 8 winter counts."""

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
from urllib.parse import urlencode

import pandas as pd

from test_river_api import (
    API_URL, DISCHARGE_UNIT, FloodClient, coordinates, display_table, utc_now, valid_number,
)


PROJECT = Path(__file__).resolve().parents[1]
MODEL = "consolidated_v4"
BASELINE = pd.date_range("2015-01-01", "2024-12-31", name="date")
EXTENSION = pd.date_range("2025-01-01", "2025-03-31", name="date")
WINTER_YEARS = range(2016, 2025)
ATTRIBUTION = "Open-Meteo Flood API; Copernicus CEMS GloFAS; CC BY 4.0 (Open-Meteo API data)"
LIMITATIONS = (
    "Modelled reanalysis. All grid cells are provisional; geographic reach and catchment "
    "matching are pending. January comparison suggests low bias for five towns, gauge "
    "reaches and drainage areas can differ, and two towns lack independent observations."
)
EVENT_LIMITATION = "High-flow event frequency alone cannot establish damage or the need for permanent flood defences."


def load_towns(path):
    towns = json.loads(path.read_text(encoding="utf-8-sig"))
    if len(towns) != 8 or len({town["town"] for town in towns}) != 8:
        raise ValueError("Expected eight unique towns")
    for town in towns:
        coordinates(town["model_grid_coordinates"])
    return towns


def request_url(points, days):
    parameters = {
        "latitude": ",".join(str(point["latitude"]) for point in points),
        "longitude": ",".join(str(point["longitude"]) for point in points),
        "daily": "river_discharge", "models": MODEL, "timezone": "GMT",
        "cell_selection": "nearest", "start_date": days[0], "end_date": days[-1],
    }
    return f"{API_URL}?{urlencode(parameters, safe=',')}"


def decode_location(payload, point, days):
    if payload.get("error"):
        raise ValueError(str(payload.get("reason", "API reported a location error")))
    returned = coordinates(payload)
    if any(not math.isclose(returned[key], point[key], abs_tol=1e-5, rel_tol=0)
           for key in point):
        raise ValueError(f"Returned unexpected grid centre: {returned}")
    if payload["daily_units"]["river_discharge"] != DISCHARGE_UNIT:
        raise ValueError("Unexpected river discharge units")
    if payload.get("utc_offset_seconds", 0) != 0:
        raise ValueError("Expected GMT dates")

    daily = payload["daily"]
    dates, flows = daily["time"], daily["river_discharge"]
    if not isinstance(dates, list) or not isinstance(flows, list) or len(dates) != len(flows):
        raise ValueError("Mismatched daily date and discharge arrays")
    if len(set(dates)) != len(dates):
        raise ValueError("Duplicate response dates")
    if not set(dates).issubset(days):
        raise ValueError("Response contains dates outside the requested interval")

    values = {day: flow for day, flow in zip(dates, flows) if valid_number(flow) and flow >= 0}
    return values, {
        "returned_coordinates": returned,
        "absent_dates": len(days) - len(dates),
        "null_values": sum(flow is None for flow in flows),
        "invalid_values": len(flows) - len(values) - sum(flow is None for flow in flows),
    }


def decode_batch(response, towns, points, days):
    payload = json.loads(response["response_body"])
    if isinstance(payload, dict) and payload.get("error"):
        raise ValueError(str(payload.get("reason", "API rejected the batch")))
    if not isinstance(payload, list) or len(payload) != len(points):
        raise ValueError("Expected one API response per requested cell")

    samples, checks = {}, {}
    for town, point, item in zip(towns, points, payload):
        name = town["town"]
        try:
            samples[name], checks[name] = decode_location(item, point, days)
        except (AttributeError, KeyError, TypeError, ValueError) as error:
            samples[name] = {}
            checks[name] = {"error": str(error)}
    return samples, checks


def fetch_window(client, towns, days, cache, refresh):
    points = [coordinates(town["model_grid_coordinates"]) for town in towns]
    url = request_url(points, days)
    key = hashlib.sha256(url.encode()).hexdigest()
    path = cache / f"{key}.json"
    if path.exists() and not refresh:
        try:
            saved = json.loads(path.read_text(encoding="utf-8"))
            if saved["source_url"] != url or not saved["retrieved_at_utc"]:
                raise ValueError("Cache provenance does not match")
            samples, checks = decode_batch(saved, towns, points, days)
            if all(len(values) == len(days) for values in samples.values()):
                return samples, {
                    "source_url": url, "retrieved_at_utc": saved["retrieved_at_utc"],
                    "cache_hit": True, "town_checks": checks,
                }
        except (OSError, KeyError, TypeError, ValueError):
            pass

    response = client.fetch(url)
    metadata = {
        "source_url": url, "retrieved_at_utc": response["retrieved_at_utc"],
        "cache_hit": False,
    }
    if response["errors"]:
        metadata["error"] = "; ".join(response["errors"])
        return {}, metadata

    try:
        samples, checks = decode_batch(response, towns, points, days)
    except (KeyError, TypeError, ValueError) as error:
        metadata["error"] = str(error)
        return {}, metadata

    metadata["town_checks"] = checks
    if all(len(values) == len(days) for values in samples.values()):
        try:
            save_text(path, json.dumps({
                "source_url": url, "retrieved_at_utc": response["retrieved_at_utc"],
                "response_body": response["response_body"],
            }))
        except OSError as error:
            print(f"Could not cache {days[0]}: {error}", file=sys.stderr)
    return samples, metadata


def dates_as_text(index):
    return index.strftime("%Y-%m-%d").tolist()


def collect(towns, cache, refresh):
    client = FloodClient()
    values = {town["town"]: {} for town in towns}
    windows = [BASELINE[BASELINE.year == year] for year in range(2015, 2025)] + [EXTENSION]
    requests = []
    for window in windows:
        days = dates_as_text(window)
        print(f"Reading {days[0]} to {days[-1]} for eight cells...", flush=True)
        samples, metadata = fetch_window(client, towns, days, cache, refresh)
        requests.append(dict(metadata, start_date=days[0], end_date=days[-1]))
        if "error" in metadata:
            print(metadata["error"], file=sys.stderr)
            if "WinError 10013" in metadata["error"]:
                break
        for name, sample in samples.items():
            values[name].update(sample)
        for name, check in metadata.get("town_checks", {}).items():
            if "error" in check or any(check[key] for key in ("absent_dates", "null_values", "invalid_values")):
                print(f"{name}: {check}", file=sys.stderr)

    index = BASELINE.append(EXTENSION)
    series = {name: pd.Series(values_by_date, index=dates_as_text(index), dtype=float)
              .set_axis(index) for name, values_by_date in values.items()}
    return series, requests


def baseline_statistics(baseline):
    valid = baseline.dropna()
    expected = len(baseline)
    count = len(valid)
    return {
        "expected_count": expected,
        "valid_count": count,
        "missing_count": expected - count,
        "completeness_pct": 100 * count / expected,
        "baseline_complete": count == expected,
        "mean_m3s": float(valid.mean()) if count else None,
        "maximum_m3s": float(valid.max()) if count else None,
        "p95_m3s": float(valid.quantile(0.95)) if count else None,
        "p99_m3s": float(valid.quantile(0.99)) if count else None,
    }


def sorted_p99(baseline):
    values = sorted(baseline.dropna())
    if not values:
        return None
    position = (len(values) - 1) * 0.99
    lower, upper = math.floor(position), math.ceil(position)
    return float(values[lower] + (values[upper] - values[lower]) * (position - lower))


def winter_events(series, year, threshold):
    days = pd.date_range(f"{year}-10-01", f"{year + 1}-03-31", name="date")
    values = series.reindex(days)
    missing = dates_as_text(values.index[values.isna()])
    segments = None
    if threshold is not None:
        above = values.ge(threshold).fillna(False)
        segments = int((above & ~above.shift(fill_value=False)).sum())
    complete = not missing and threshold is not None
    return {
        "winter": f"{year}/{(year + 1) % 100:02d}",
        "start_date": days[0].date().isoformat(), "end_date": days[-1].date().isoformat(),
        "expected_days": len(days), "missing_days": len(missing), "missing_dates": missing,
        "event_count": segments if complete else None,
        "observed_high_flow_segments": segments,
        "status": "complete" if complete else ("incomplete_baseline" if threshold is None else "missing_days"),
    }


def total_events(winters):
    counts = [winter["event_count"] for winter in winters]
    return sum(counts) if None not in counts else None


def winter_summary(series, stats):
    threshold = stats["p99_m3s"] if stats["baseline_complete"] else None
    winters = [winter_events(series, year, threshold) for year in WINTER_YEARS]
    first = total_events(winters[:4])
    last = total_events(winters[-4:])
    return {
        "p99_threshold_m3s": threshold, "winters": winters,
        "total_events": total_events(winters), "first_four_events": first,
        "last_four_events": last,
        "last_four_had_more": last > first if first is not None and last is not None else None,
    }


def rank_towns(rows):
    if not rows or any(row["total_events"] is None for row in rows):
        return {"status": "incomplete", "most_events": None, "towns": []}
    maximum = max(row["total_events"] for row in rows)
    return {"status": "complete", "most_events": maximum,
            "towns": [row["town"] for row in rows if row["total_events"] == maximum]}


def save_text(path, content):
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(content, encoding="utf-8")
    temporary.replace(path)


def daily_csv(towns, series, days):
    return pd.concat([
        pd.DataFrame({
            "town": town["town"], "river": town["river"], "date": dates_as_text(days),
            "discharge_m3s": series[town["town"]].reindex(days).to_numpy(),
        })
        for town in towns
    ], ignore_index=True).to_csv(index=False, na_rep="")


def build_reports(data, towns, series, requests):
    generated = utc_now().isoformat()
    retrievals = [request["retrieved_at_utc"] for request in requests if request["retrieved_at_utc"]]
    metadata = {
        "source": ATTRIBUTION, "api_url": API_URL,
        "documentation_url": "https://open-meteo.com/en/docs/flood-api",
        "licence_url": "https://open-meteo.com/en/license",
        "model": MODEL, "timezone": "GMT", "cell_selection": "nearest",
        "baseline_start": "2015-01-01", "baseline_end": "2024-12-31",
        "winter_extension_start": "2025-01-01", "winter_extension_end": "2025-03-31",
        "generated_at_utc": generated,
        "latest_response_retrieved_at_utc": max(retrievals, default=None),
        "limitations": LIMITATIONS,
    }
    summaries, events = [], []
    for town in towns:
        name = town["town"]
        baseline = series[name].reindex(BASELINE)
        stats = baseline_statistics(baseline)
        point = town["model_grid_coordinates"]
        identity = {"town": name, "river": town["river"],
                    "model_latitude": point["latitude"], "model_longitude": point["longitude"],
                    "validation_status": "provisional"}
        summaries.append(dict(identity, **stats))
        events.append(dict(identity, **winter_summary(series[name], stats)))

    clonmel = next(row for row in summaries if row["town"] == "Clonmel")
    independent = sorted_p99(series["Clonmel"].reindex(BASELINE))
    verified = independent is not None and math.isclose(
        independent, clonmel["p99_m3s"], rel_tol=1e-12, abs_tol=1e-12,
    )
    if independent is not None and not verified:
        raise ValueError("Clonmel P99 verification failed")
    verification = {
        "sorted_linear_interpolation_m3s": independent, "pandas_m3s": clonmel["p99_m3s"],
        "match": verified if independent is not None else None,
        "baseline_complete": clonmel["baseline_complete"],
    }
    ranking = rank_towns(events)
    summary_csv = pd.DataFrame([dict(metadata, **row) for row in summaries]).to_csv(index=False)
    event_rows = []
    for town in events:
        fields = {key: value for key, value in town.items() if key != "winters"}
        for winter in town["winters"]:
            event_rows.append(dict(fields, **winter, ranking_status=ranking["status"],
                                   most_events=ranking["most_events"],
                                   ranked_towns=", ".join(ranking["towns"])))
            event_rows[-1]["missing_dates"] = ",".join(winter["missing_dates"])
    files = {
        "historical_flows.csv": daily_csv(towns, series, BASELINE),
        "historical_flows_2025_q1.csv": daily_csv(towns, series, EXTENSION),
        "historical_summary.csv": summary_csv,
        "historical_summary.json": json.dumps(dict(
            metadata, requests=requests, clonmel_p99_check=verification,
            expected_records_per_town=len(BASELINE), expected_records_total=len(BASELINE) * len(towns),
            valid_records_total=sum(row["valid_count"] for row in summaries), towns=summaries,
        ), indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        "winter_events.csv": pd.DataFrame(event_rows).to_csv(index=False),
        "winter_events.json": json.dumps(dict(
            metadata, rule=8, interpretation=EVENT_LIMITATION, ranking=ranking, towns=events,
        ), indent=2, ensure_ascii=False, allow_nan=False) + "\n",
    }
    for filename, content in files.items():
        save_text(data / filename, content)
    return summaries, events, ranking, verification


def show_summary(summaries, events, ranking, verification):
    def text(value, decimals=None):
        if value is None:
            return "-"
        return str(value) if decimals is None else f"{value:.{decimals}f}"

    rows = []
    for summary, event in zip(summaries, events):
        rows.append([
            summary["town"], f"{summary['valid_count']}/{summary['expected_count']}",
            text(summary["p95_m3s"], 2), text(summary["p99_m3s"], 2),
            "Complete" if summary["baseline_complete"] else "Incomplete",
            "/".join(text(winter["event_count"]) for winter in event["winters"]),
            text(event["total_events"]),
        ])
    print("\nP95/P99 in m^3/s. Winters in order 2016/17 to 2024/25; '-' = unavailable.")
    display_table(["Town", "Valid", "P95", "P99", "Baseline", "Winter counts", "Total"], rows)
    if verification["match"]:
        print(f"Clonmel P99 verified by sorted linear interpolation: {verification['pandas_m3s']:.6f} m^3/s")
    if ranking["status"] == "complete":
        print(f"Most events: {', '.join(ranking['towns'])} ({ranking['most_events']})")
    else:
        print("Nine-winter ranking unavailable until all towns have complete results.")
    print(EVENT_LIMITATION)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Request all windows again")
    args = parser.parse_args()
    data = PROJECT / "data"
    cache = data / "historical_cache"
    try:
        towns = load_towns(data / "towns.json")
        cache.mkdir(exist_ok=True)
        series, requests = collect(towns, cache, args.refresh)
        if not any(values.reindex(BASELINE).notna().any() for values in series.values()):
            raise ValueError("No usable baseline observations retrieved; output files were not written")
        summaries, events, ranking, verification = build_reports(data, towns, series, requests)
    except (OSError, AttributeError, KeyError, TypeError, ValueError) as error:
        print(f"Historical build failed: {error}", file=sys.stderr)
        return 1
    show_summary(summaries, events, ranking, verification)
    print(f"Saved historical and winter reports in {data}")
    return 0 if ranking["status"] == "complete" else 2


if __name__ == "__main__":
    sys.exit(main())
