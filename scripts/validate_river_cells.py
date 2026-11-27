"""Compare short GloFAS reanalysis samples around River Watch's original cells."""

import json
import statistics
import sys
from pathlib import Path
from urllib.parse import urlencode

from test_river_api import (
    API_URL, DISCHARGE_UNIT, HISTORICAL_DATES, FloodClient, coordinate_text,
    coordinates, display_table, distance_km, number_text, utc_now, valid_number,
)


PROJECT = Path(__file__).resolve().parents[1]
MODEL = "consolidated_v4"
GRID_STEP = 0.05
BATCH_SIZE = 16
PRIORITY = ("Fermoy", "Bandon", "Athlone")
CARDINAL = [("N", 1, 0), ("S", -1, 0), ("E", 0, 1), ("W", 0, -1)]
DIAGONAL = [("NE", 1, 1), ("NW", 1, -1), ("SE", -1, 1), ("SW", -1, -1)]


def grid_key(point):
    # Ignore the few millionths of a degree present in the API's grid coordinates.
    return tuple(round(point[axis], 3) for axis in ("latitude", "longitude"))


def check_sample(payload):
    if not isinstance(payload, dict):
        raise ValueError("Expected a location response object")
    if payload.get("error"):
        raise ValueError(str(payload.get("reason", "API reported a location error")))

    returned = coordinates(payload)
    units = payload.get("daily_units")
    if not isinstance(units, dict) or units.get("river_discharge") != DISCHARGE_UNIT:
        raise ValueError(f"Expected river_discharge in {DISCHARGE_UNIT}")
    daily = payload.get("daily")
    if not isinstance(daily, dict) or daily.get("time") != HISTORICAL_DATES:
        raise ValueError("Historical dates do not equal 1-3 January 2020 in UTC")
    values = daily.get("river_discharge")
    if (not isinstance(values, list) or len(values) != len(HISTORICAL_DATES)
            or any(not valid_number(value) or value < 0 for value in values)):
        raise ValueError("Missing or invalid daily discharge")
    return returned, {
        "unit": DISCHARGE_UNIT,
        "daily_discharge": dict(zip(HISTORICAL_DATES, values)),
        "mean": statistics.mean(values),
        "minimum": min(values),
        "maximum": max(values),
    }


def original_cells(towns, old_report):
    samples = {row["town"]: row for row in old_report["towns"]}
    originals = {}
    for town in towns:
        name = town["town"]
        row = samples[name]
        point = coordinates(town["requested_coordinates"])
        saved = row["historical"]
        if (row["river"] != town["river"] or coordinates(row["requested_coordinates"]) != point
                or saved["model"] != MODEL):
            raise ValueError(f"{name}: original sample does not match the town or model")
        returned, discharge = check_sample(json.loads(saved["response_body"]))
        originals[name] = {
            "requested_coordinates": point,
            "returned_coordinates": returned,
            "discharge": discharge,
            "source_url": saved["source_url"],
            "retrieved_at_utc": saved["retrieved_at_utc"],
            "forecast_peak_m3s": row["max_forecast_m3s"],
        }
    return originals


def make_plan(towns, originals):
    # Cache by historical grid centre across towns, including previously sampled cells.
    cached = {grid_key(value["returned_coordinates"]): value for value in originals.values()}
    probes = {}
    plans = {}
    ordered = sorted(towns, key=lambda town: town["town"] not in PRIORITY)
    for town in ordered:
        name = town["town"]
        latitude, longitude = grid_key(originals[name]["returned_coordinates"])
        offsets = CARDINAL + DIAGONAL if name in PRIORITY else CARDINAL
        plans[name] = []
        for direction, dy, dx in offsets:
            key = (round(latitude + dy * GRID_STEP, 3), round(longitude + dx * GRID_STEP, 3))
            plans[name].append((direction, key))
            if key not in cached:
                probes.setdefault(key, {"latitude": key[0], "longitude": key[1]})
    return cached, probes, plans


def fetch_batch(client, points):
    params = {
        "latitude": ",".join(str(point["latitude"]) for point in points),
        "longitude": ",".join(str(point["longitude"]) for point in points),
        "daily": "river_discharge", "models": MODEL, "timezone": "GMT",
        "cell_selection": "nearest", "start_date": HISTORICAL_DATES[0],
        "end_date": HISTORICAL_DATES[-1],
    }
    response = client.fetch(f"{API_URL}?{urlencode(params, safe=',')}")
    response["requested_coordinates"] = points
    try:
        if response["errors"]:
            raise ValueError("; ".join(response["errors"]))
        payload = json.loads(response["response_body"])
        if isinstance(payload, dict) and payload.get("error"):
            raise ValueError(str(payload.get("reason", "The API rejected the batch")))
        if len(points) == 1 and isinstance(payload, dict):
            payload = [payload]
        if not isinstance(payload, list) or len(payload) != len(points):
            raise ValueError("Response count does not match the batch request")
    except ValueError as error:
        return response, [{"error": str(error)} for _ in points]

    candidates = []
    for point, item in zip(points, payload):
        candidate = {"source_url": response["source_url"],
                     "retrieved_at_utc": response["retrieved_at_utc"]}
        try:
            if isinstance(item, dict) and not item.get("error"):
                returned = coordinates(item)
                candidate["returned_coordinates"] = returned
                if any(abs(returned[axis] - point[axis]) > GRID_STEP / 2 + 0.0001
                       for axis in point):
                    raise ValueError("Returned centre is too far from its paired request")
            _, candidate["discharge"] = check_sample(item)
        except ValueError as error:
            candidate["error"] = str(error)
        candidates.append(candidate)
    return response, candidates


def town_results(towns, originals, cache, plan):
    results = []
    for town in towns:
        name = town["town"]
        origin = originals[name]
        point = origin["requested_coordinates"]
        original = dict(origin, distance_from_town_km=distance_km(point, origin["returned_coordinates"]))
        seen_cells = {grid_key(origin["returned_coordinates"]): "Original"}
        alternatives = []
        for direction, key in plan[name]:
            result = cache[key]
            requested = {"latitude": key[0], "longitude": key[1]}
            returned = result.get("returned_coordinates")
            candidate = {
                "direction": direction,
                "requested_coordinates": requested,
                "returned_coordinates": returned,
                "distance_from_town_km": distance_km(point, returned) if returned else None,
                "discharge": result.get("discharge"),
                "source_url": result.get("source_url"),
                "retrieved_at_utc": result.get("retrieved_at_utc"),
                "validation_status": "unvalidated",
            }
            if "error" in result:
                candidate["error"] = result["error"]
            elif returned:
                actual = grid_key(returned)
                if actual in seen_cells:
                    candidate["duplicate_of"] = seen_cells[actual]
                else:
                    seen_cells[actual] = direction
            alternatives.append(candidate)
        results.append({
            "town": name, "river": town["river"],
            "gauge_reference": {**town["opw_station"], "url": town["source_references"]["opw_station"]},
            "original_cell": original,
            "alternatives": alternatives,
            "validation_status": "unvalidated",
        })
    return results


def show_results(results):
    rows = []
    for town in results:
        entries = [("Original", town["original_cell"])]
        entries.extend((cell["direction"], cell) for cell in town["alternatives"])
        for label, cell in entries:
            stats = cell["discharge"] or {}
            status = "Unavailable" if "error" in cell else "Unvalidated"
            if "duplicate_of" in cell:
                status = "Same as " + cell["duplicate_of"]
            rows.append([
                town["town"], label, coordinate_text(cell["requested_coordinates"]),
                coordinate_text(cell["returned_coordinates"]), number_text(cell["distance_from_town_km"]),
                *(number_text(stats.get(key)) for key in ("mean", "minimum", "maximum")), status,
            ])
    print("\nHistorical sample, 1-3 January 2020 UTC. Discharge in m^3/s.")
    display_table(
        ["Town", "Cell", "Requested", "Returned", "km", "Mean", "Min", "Max", "Status"], rows,
    )


def main():
    try:
        data = PROJECT / "data"
        towns = json.loads((data / "towns.json").read_text(encoding="utf-8-sig"))
        old_report = json.loads((data / "river_api_samples.json").read_text(encoding="utf-8-sig"))
        if len(towns) != 8 or len({town["town"] for town in towns}) != 8:
            raise ValueError("Expected eight unique towns")
        originals = original_cells(towns, old_report)
        cache, probes, plan = make_plan(towns, originals)
    except (OSError, ValueError, TypeError, KeyError, AttributeError) as error:
        print(f"Cannot prepare candidates: {error}", file=sys.stderr)
        return 1

    started_at = utc_now().isoformat()
    batches = []
    keys = list(probes)
    client = FloodClient()
    for start in range(0, len(keys), BATCH_SIZE):
        subset = keys[start:start + BATCH_SIZE]
        print(f"Checking {len(subset)} requested grid centres...", flush=True)
        batch, candidates = fetch_batch(client, [probes[key] for key in subset])
        batches.append(batch)
        for key, candidate in zip(subset, candidates):
            candidate.setdefault("source_url", batch["source_url"])
            candidate.setdefault("retrieved_at_utc", batch["retrieved_at_utc"])
            cache[key] = candidate
        for error in dict.fromkeys(item["error"] for item in candidates if "error" in item):
            print(f"Batch {len(batches)}: {error}", file=sys.stderr)

    results = town_results(towns, originals, cache, plan)
    report = {
        "run_started_at_utc": started_at, "model": MODEL, "historical_utc_dates": HISTORICAL_DATES,
        "original_report": "data/river_api_samples.json",
        "unique_new_requests": len(probes), "batches": batches, "towns": results,
    }
    destination = data / "river_cell_candidates.json"
    temporary = destination.with_suffix(".json.tmp")
    try:
        temporary.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        temporary.replace(destination)
    except OSError as error:
        print(f"Cannot save {destination}: {error}", file=sys.stderr)
        return 1

    show_results(results)
    print(f"\nSaved {destination}")
    return int(any("error" in item for town in results for item in town["alternatives"]))


if __name__ == "__main__":
    sys.exit(main())
