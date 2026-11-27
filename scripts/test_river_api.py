"""Fetch three forecast and three reanalysis days per River Watch candidate."""

import json
import math
import sys
import time
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


PROJECT = Path(__file__).resolve().parents[1]
API_URL = "https://flood-api.open-meteo.com/v1/flood"
TIMEOUT_SECONDS = 15
REQUEST_INTERVAL_SECONDS = 1
MAX_ATTEMPTS = 3
MAX_RETRY_WAIT_SECONDS = 30
HISTORICAL_DATES = ["2020-01-01", "2020-01-02", "2020-01-03"]
DISCHARGE_UNIT = "m\u00b3/s"


def utc_now():
    return datetime.now(timezone.utc)


def valid_number(value):
    return type(value) in (int, float) and math.isfinite(value)


def coordinates(payload):
    latitude, longitude = payload.get("latitude"), payload.get("longitude")
    if not (valid_number(latitude) and -90 <= latitude <= 90
            and valid_number(longitude) and -180 <= longitude <= 180):
        raise ValueError("Missing or invalid latitude/longitude")
    return {"latitude": latitude, "longitude": longitude}


def distance_km(start, end):
    lat1, lat2 = map(math.radians, (start["latitude"], end["latitude"]))
    delta_lat = lat2 - lat1
    delta_lon = math.radians(end["longitude"] - start["longitude"])
    haversine = (math.sin(delta_lat / 2) ** 2
                 + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lon / 2) ** 2)
    return 6371.0088 * 2 * math.asin(math.sqrt(min(1, haversine)))


def retry_delay(retry_after, attempt):
    fallback = 2 ** attempt
    if not retry_after:
        return fallback
    try:
        if retry_after.isdecimal():
            return max(fallback, int(retry_after))
        timestamp = parsedate_to_datetime(retry_after)
        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)
        return max(fallback, (timestamp - utc_now()).total_seconds())
    except (ValueError, TypeError, OverflowError):
        return fallback


class FloodClient:
    def __init__(self):
        self.next_request = 0
        self.rate_limited = False

    def fetch(self, url):
        result = {
            "source_url": url,
            "retrieved_at_utc": None,
            "http_status": None,
            "response_body": None,
            "errors": [],
            "attempts": [],
        }
        if self.rate_limited:
            result["errors"].append("Skipped after the API rate limited this run")
            return result

        for attempt in range(1, MAX_ATTEMPTS + 1):
            time.sleep(max(0, self.next_request - time.monotonic()))
            request = Request(url, headers={"Accept": "application/json",
                                            "User-Agent": "RiverWatch-CA2/1.0"})
            started = utc_now().isoformat()
            result["http_status"] = None
            result["retrieved_at_utc"] = None
            result["response_body"] = None
            retry_after = None
            error_message = None
            self.next_request = time.monotonic() + REQUEST_INTERVAL_SECONDS
            try:
                with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
                    result["http_status"] = response.status
                    result["response_body"] = response.read().decode("utf-8", errors="replace")
                    result["retrieved_at_utc"] = utc_now().isoformat()
            except HTTPError as error:
                with error:
                    result["http_status"] = error.code
                    retry_after = error.headers.get("Retry-After")
                    error_message = f"HTTP {error.code}: {error.reason}"
                    try:
                        result["response_body"] = error.read().decode("utf-8", errors="replace")
                        result["retrieved_at_utc"] = utc_now().isoformat()
                    except (OSError, HTTPException) as read_error:
                        error_message += f"; response body unavailable: {read_error}"
            except (URLError, OSError, HTTPException) as error:
                error_message = f"Request failed: {error}"

            status = result["http_status"]
            result["attempts"].append({
                "started_at_utc": started,
                "retrieved_at_utc": result["retrieved_at_utc"],
                "http_status": status,
                "response_body": result["response_body"],
                "error": error_message,
            })
            if error_message is None:
                return result

            transient = status in (429, 500, 502, 503, 504)
            delay = retry_delay(retry_after, attempt) if transient else 0
            if transient and attempt < MAX_ATTEMPTS and delay <= MAX_RETRY_WAIT_SECONDS:
                self.next_request = time.monotonic() + delay
                continue

            result["errors"].append(error_message)
            if status == 429 or (transient and delay > MAX_RETRY_WAIT_SECONDS):
                self.rate_limited = True
                result["errors"].append("Further requests paused for this run")
            return result


def get_sample(client, requested, model, expected_dates, date_parameters):
    params = {
        **requested, "daily": "river_discharge", "timezone": "GMT",
        "cell_selection": "nearest", "models": model, **date_parameters,
    }
    sample = client.fetch(f"{API_URL}?{urlencode(params)}")
    sample.update({
        "model": model,
        "returned_coordinates": None,
        "distance_km": None,
        "unit": None,
        "daily_discharge": dict.fromkeys(expected_dates),
    })
    if sample["errors"]:
        return sample

    try:
        payload = json.loads(sample["response_body"])
        if not isinstance(payload, dict):
            raise ValueError("Expected one API response object")
        if payload.get("error"):
            raise ValueError(str(payload.get("reason", "API reported an error")))
    except ValueError as error:
        sample["errors"].append(f"Invalid API response: {error}")
        return sample

    try:
        returned = coordinates(payload)
        sample["returned_coordinates"] = returned
        sample["distance_km"] = distance_km(requested, returned)
    except ValueError as error:
        sample["errors"].append(str(error))

    units = payload.get("daily_units")
    sample["unit"] = units.get("river_discharge") if isinstance(units, dict) else None
    if sample["unit"] != DISCHARGE_UNIT:
        sample["errors"].append(f"Expected discharge in {DISCHARGE_UNIT}, got {sample['unit']!r}")

    daily = payload.get("daily")
    dates = daily.get("time") if isinstance(daily, dict) else None
    flows = daily.get("river_discharge") if isinstance(daily, dict) else None
    if (not isinstance(dates, list) or not isinstance(flows, list)
            or len(dates) != len(flows) or any(not isinstance(day, str) for day in dates)
            or len(set(dates)) != len(dates)):
        sample["errors"].append("Missing or inconsistent daily dates and discharge arrays")
        return sample

    by_date = dict(zip(dates, flows))
    for day in expected_dates:
        flow = by_date.get(day)
        if valid_number(flow) and flow >= 0:
            sample["daily_discharge"][day] = flow
        else:
            sample["errors"].append(f"{day}: missing or invalid discharge")
    return sample


def check_town(client, town, forecast_dates):
    requested = coordinates(town["requested_coordinates"])
    forecast = get_sample(client, requested, "forecast_v4", forecast_dates, {"forecast_days": 3})
    historical = get_sample(
        client, requested, "consolidated_v4", HISTORICAL_DATES,
        {"start_date": HISTORICAL_DATES[0], "end_date": HISTORICAL_DATES[-1]},
    )
    forecast_cell = forecast["returned_coordinates"]
    historical_cell = historical["returned_coordinates"]
    same_cell = None
    if forecast_cell is not None and historical_cell is not None:
        same_cell = all(
            math.isclose(forecast_cell[key], historical_cell[key], abs_tol=1e-5, rel_tol=0)
            for key in ("latitude", "longitude")
        )
    values = list(forecast["daily_discharge"].values())
    maximum = None
    if forecast["unit"] == DISCHARGE_UNIT and None not in values:
        maximum = max(values)
    return {
        "town": town["town"],
        "river": town["river"],
        "requested_coordinates": requested,
        "forecast": forecast,
        "historical": historical,
        "max_forecast_m3s": maximum,
        "same_grid_cell": same_cell,
        "river_validation_status": "unvalidated",
    }


def display_table(headers, rows):
    widths = [max(map(len, column)) for column in zip(headers, *rows)]
    for row in [headers, ["-" * width for width in widths], *rows]:
        print("  ".join(value.ljust(width) for value, width in zip(row, widths)).rstrip())


def coordinate_text(point):
    if point is None:
        return "-"
    return f"{point['latitude']:.6f}, {point['longitude']:.6f}"


def number_text(number):
    return "-" if number is None else f"{number:.2f}"


def show_results(results, forecast_dates):
    for key, dates in (("forecast", forecast_dates), ("historical", HISTORICAL_DATES)):
        print(f"\n{key.capitalize()} daily discharge (UTC dates)")
        rows = []
        for result in results:
            sample = result[key]
            unit = "m^3/s" if sample["unit"] == DISCHARGE_UNIT else "Unknown"
            values = [number_text(value) if unit != "Unknown" else "-"
                      for value in sample["daily_discharge"].values()]
            rows.append([result["town"], unit, *values])
        display_table(["Town", "Unit", *dates], rows)

    print("\nCoordinates (WGS84 latitude, longitude) and distances from request")
    rows = []
    for result in results:
        same = {True: "Yes", False: "No", None: "Unknown"}[result["same_grid_cell"]]
        rows.append([
            result["town"], coordinate_text(result["requested_coordinates"]),
            coordinate_text(result["forecast"]["returned_coordinates"]),
            number_text(result["forecast"]["distance_km"]),
            coordinate_text(result["historical"]["returned_coordinates"]),
            number_text(result["historical"]["distance_km"]), same,
            number_text(result["max_forecast_m3s"]),
        ])
    display_table(
        ["Town", "Requested", "Forecast cell", "km", "Historical cell", "km", "Same cell",
         "Max m^3/s"], rows,
    )

    for result in results:
        for key in ("forecast", "historical"):
            for error in result[key]["errors"]:
                print(f"{result['town']} ({key}): {error}", file=sys.stderr)


def main():
    started = utc_now()
    forecast_dates = [(started.date() + timedelta(days=i)).isoformat() for i in range(3)]
    try:
        towns = json.loads((PROJECT / "data" / "towns.json").read_text(encoding="utf-8-sig"))
        if (not isinstance(towns, list) or len(towns) != 8
                or len({town["town"] for town in towns}) != 8):
            raise ValueError("Expected eight unique town records")
        for town in towns:
            coordinates(town["requested_coordinates"])
            if not town["town"] or not town["river"]:
                raise ValueError("Each candidate needs a town and river name")
    except (OSError, KeyError, TypeError, AttributeError, ValueError) as error:
        print(f"Could not read data/towns.json: {error}", file=sys.stderr)
        return 1

    client = FloodClient()
    results = []
    for town in towns:
        print(f"Checking {town['town']}...", flush=True)
        results.append(check_town(client, town, forecast_dates))

    destination = PROJECT / "data" / "river_api_samples.json"
    temporary = destination.with_suffix(".json.tmp")
    report = {"run_started_at_utc": started.isoformat(), "towns": results}
    try:
        temporary.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                             encoding="utf-8")
        temporary.replace(destination)
    except OSError as error:
        print(f"Could not save {destination}: {error}", file=sys.stderr)
        return 1

    show_results(results, forecast_dates)
    print(f"\nSaved {destination}")
    print("All river matches require independent validation.")
    return int(any(result[key]["errors"] for result in results
                   for key in ("forecast", "historical")))


if __name__ == "__main__":
    sys.exit(main())
