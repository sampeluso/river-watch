"""Compare January 2020 Open-Meteo values with manually checked gauge CSVs."""

import argparse
import csv
import json
import math
import statistics
import sys
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode

from test_river_api import (
    API_URL, DISCHARGE_UNIT, FloodClient, coordinate_text, coordinates,
    display_table, number_text, valid_number,
)
from validate_river_cells import BATCH_SIZE, MODEL, grid_key


PROJECT = Path(__file__).resolve().parents[1]
SHORTLIST = dict(zip(
    ("Clonmel", "Fermoy", "Mallow", "Bandon", "Enniscorthy", "Ennis", "Athlone",
     "Carrick-on-Shannon"),
    ("Original", "N", "Original", "N", "Original", "W", "W", "Original"),
))
EXTRA_GAUGES = {
    "Fermoy": ["18003"], "Mallow": ["18003"], "Bandon": ["20002"],
    "Enniscorthy": ["12001"], "Ennis": ["27002"],
    "Carrick-on-Shannon": ["26085", "26089"],
}
JANUARY = [(date(2020, 1, 1) + timedelta(days=i)).isoformat() for i in range(31)]
DEFAULT_START = date(2015, 1, 1)
DEFAULT_END = date(2024, 12, 31)


def load_cells():
    data = PROJECT / "data"
    towns = json.loads((data / "towns.json").read_text(encoding="utf-8-sig"))
    report = json.loads((data / "river_cell_candidates.json").read_text(encoding="utf-8-sig"))
    if report["model"] != MODEL:
        raise ValueError(f"Candidate report must use {MODEL}")
    if len(towns) != len(SHORTLIST) or {town["town"] for town in towns} != set(SHORTLIST):
        raise ValueError("Expected the eight River Watch towns")
    saved = {row["town"]: row for row in report["towns"]}
    result = {}
    for town in towns:
        name = town["town"]
        row = saved[name]
        original = row["original_cell"]
        if (town["river"] != row["river"] or coordinates(town["requested_coordinates"])
                != coordinates(original["requested_coordinates"])):
            raise ValueError(f"{name}: candidate report does not match towns.json")

        entries = [("Original", original)]
        entries.extend((cell["direction"], cell) for cell in row["alternatives"])
        cells = {}
        for label, cell in entries:
            if cell.get("returned_coordinates") and cell.get("discharge") and not cell.get("error"):
                cells[label] = coordinates(cell["returned_coordinates"])
        if SHORTLIST[name] not in cells:
            raise ValueError(f"{name}: the shortlisted cell has no successful saved response")
        result[name] = {
            "cells": cells,
            "gauges": [town["opw_station"]["id"], *EXTRA_GAUGES.get(name, [])],
        }
    return result


def read_gauge(path, days):
    """Import ISO dates and discharge in m3/s from a quality-checked export."""
    target = set(days)
    values = {}
    seen = set()
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if not reader.fieldnames or not {"date", "discharge_m3s"}.issubset(reader.fieldnames):
            raise ValueError("CSV needs date and discharge_m3s columns")
        for row in reader:
            day = date.fromisoformat(row["date"].strip()).isoformat()
            if day not in target:
                continue
            if day in seen:
                raise ValueError(f"Duplicate date {day}")
            seen.add(day)
            value = (row.get("discharge_m3s") or "").strip()
            if not value:
                continue
            value = float(value)
            if not valid_number(value) or value < 0:
                raise ValueError(f"Invalid discharge on {day}; leave flagged or missing values blank")
            values[day] = value
    return values


def fetch_model(client, points, days):
    keys = list(points)
    output = {}
    for offset in range(0, len(keys), BATCH_SIZE):
        batch = keys[offset:offset + BATCH_SIZE]
        params = {
            "latitude": ",".join(str(points[key]["latitude"]) for key in batch),
            "longitude": ",".join(str(points[key]["longitude"]) for key in batch),
            "daily": "river_discharge", "models": MODEL, "timezone": "GMT",
            "cell_selection": "nearest", "start_date": days[0], "end_date": days[-1],
        }
        url = f"{API_URL}?{urlencode(params, safe=',')}"
        response = client.fetch(url)
        try:
            if response["errors"]:
                raise ValueError("; ".join(response["errors"]))
            payload = json.loads(response["response_body"])
            if isinstance(payload, dict) and payload.get("error"):
                raise ValueError(str(payload.get("reason", "API rejected request")))
            if isinstance(payload, dict) and len(batch) == 1:
                payload = [payload]
            if not isinstance(payload, list) or len(payload) != len(batch):
                raise ValueError("API returned a different number of locations")
        except ValueError as error:
            print(f"{days[0]} to {days[-1]}: {error}", file=sys.stderr)
            print(url, file=sys.stderr)
            continue

        for key, item in zip(batch, payload):
            try:
                if not isinstance(item, dict) or item.get("error"):
                    raise ValueError("Invalid location response")
                if grid_key(coordinates(item)) != key:
                    raise ValueError("Returned grid centre differs from the saved candidate")
                if item.get("daily_units", {}).get("river_discharge") != DISCHARGE_UNIT:
                    raise ValueError("Unexpected discharge unit")
                daily = item["daily"]
                values = daily["river_discharge"]
                if daily["time"] != days or not isinstance(values, list) or len(values) != len(days):
                    raise ValueError("Requested days and returned arrays differ")
                output[key] = {day: value for day, value in zip(days, values)
                               if valid_number(value) and value >= 0}
            except (AttributeError, KeyError, TypeError, ValueError) as error:
                print(f"{key}: {error}", file=sys.stderr)
    return output


def compare(model, gauge):
    days = sorted(model.keys() & gauge.keys())
    if not days:
        return ["0", "-", "-", "-", "-", "-", "-", "-"]
    simulated = [model[day] for day in days]
    observed = [gauge[day] for day in days]
    differences = [a - b for a, b in zip(simulated, observed)]
    gauge_mean = statistics.mean(observed)
    model_mean = statistics.mean(simulated)
    ratio = model_mean / gauge_mean if gauge_mean else None
    correlation = None
    if len(days) >= 3 and len(set(simulated)) > 1 and len(set(observed)) > 1:
        correlation = statistics.correlation(simulated, observed)
    return [str(len(days)), *(number_text(value) for value in (
        model_mean, gauge_mean, ratio, statistics.mean(differences),
        statistics.mean(map(abs, differences)), math.sqrt(statistics.mean(d*d for d in differences)),
        correlation,
    ))]


def report_coverage(client, towns, start, end):
    boundaries = [
        [(start + timedelta(days=i)).isoformat() for i in range(3)],
        [(end - timedelta(days=i)).isoformat() for i in (2, 1, 0)],
    ]
    points = {grid_key(point): point for name, town in towns.items()
              for point in [town["cells"][SHORTLIST[name]]]}
    windows = [fetch_model(client, points, days) for days in boundaries]
    rows = []
    for name, town in towns.items():
        point = town["cells"][SHORTLIST[name]]
        key = grid_key(point)
        counts = [f"{len(window[key])}/3" if key in window else "Unknown" for window in windows]
        rows.append([name, coordinate_text(point), *counts])
    print("\nBoundary spot-checks. Interior coverage remains untested.")
    labels = [f"{days[0]} to {days[-1]}" for days in boundaries]
    display_table(["Town", "Proposed centre", *labels], rows)
    return all(len(window.get(key, {})) == 3 for window in windows for key in points)


def report_comparisons(client, towns, directory):
    gauges = {}
    failed = False
    for station in dict.fromkeys(station for town in towns.values() for station in town["gauges"]):
        path = directory / f"{station}.csv"
        if not path.is_file():
            continue
        try:
            gauges[station] = read_gauge(path, JANUARY)
            if not gauges[station]:
                print(f"{path}: no usable January 2020 dates", file=sys.stderr)
        except (AttributeError, OSError, TypeError, ValueError) as error:
            print(f"{path}: {error}", file=sys.stderr)
            failed = True

    points = {grid_key(point): point for town in towns.values()
              if any(gauges.get(station) for station in town["gauges"])
              for point in town["cells"].values()}
    model = fetch_model(client, points, JANUARY)
    rows = []
    for name, town in towns.items():
        imported = [station for station in town["gauges"] if gauges.get(station)]
        if not imported:
            rows.append([name, SHORTLIST[name] + "*", "/".join(town["gauges"]),
                         *compare({}, {}), "No usable gauge CSV"])
            failed = True
            continue
        for station in imported:
            for label, point in town["cells"].items():
                series = model.get(grid_key(point), {})
                metrics = compare(series, gauges[station])
                if metrics[0] == "0":
                    failed = True
                rows.append([name, label + ("*" if label == SHORTLIST[name] else ""), station,
                             *metrics, "Pending reach check" if metrics[0] != "0" else "No overlap"])
    print("\nJanuary 2020. * Proposed cell. Means and errors in m^3/s.")
    print("Bias = model minus gauge; ratio = model mean / gauge mean; r = daily Pearson correlation.")
    display_table(["Town", "Cell", "Gauge", "Days", "Model", "Gauge mean", "Ratio", "Bias",
                   "MAE", "RMSE", "r", "Status"], rows)
    return not failed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gauge-dir", type=Path, help="Directory containing station-ID CSV files")
    parser.add_argument("--coverage", action="store_true", help="Probe the two historical boundaries")
    parser.add_argument("--start-date", type=date.fromisoformat, help="Coverage start (default 2015-01-01)")
    parser.add_argument("--end-date", type=date.fromisoformat, help="Coverage end (default 2024-12-31)")
    args = parser.parse_args()
    if not args.coverage and (args.start_date is not None or args.end_date is not None):
        parser.error("coverage dates require --coverage")
    start = args.start_date or DEFAULT_START
    end = args.end_date or DEFAULT_END
    if args.coverage and (end - start).days < 5:
        parser.error("coverage needs at least six days for two separate three-day windows")
    if args.gauge_dir is None and not args.coverage:
        parser.error("supply --gauge-dir and/or --coverage")
    if args.gauge_dir is not None and not args.gauge_dir.is_dir():
        parser.error("--gauge-dir must be an existing directory")
    try:
        towns = load_cells()
    except (OSError, AttributeError, KeyError, TypeError, ValueError) as error:
        print(f"Could not load candidate cells: {error}", file=sys.stderr)
        return 1
    client = FloodClient()
    checks = []
    if args.coverage:
        checks.append(report_coverage(client, towns, start, end))
    if args.gauge_dir is not None:
        checks.append(report_comparisons(client, towns, args.gauge_dir))
    return int(not all(checks))


if __name__ == "__main__":
    sys.exit(main())
