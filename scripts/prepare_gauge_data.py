"""Convert January 2020 IHRN observed runoff to station-ID discharge CSVs."""

import argparse
import hashlib
import re
import sys
from pathlib import Path

import pandas as pd


PROJECT = Path(__file__).resolve().parents[1]
OBSERVED_MD5 = "49f07b7c9452c255dc6f5b0ffb9ba0a5"
JANUARY = pd.date_range("2020-01-01", "2020-01-31", name="date")
GAUGE_LINK = re.compile(r"https://waterlevel\.ie/0{0,5}([0-9]{5})/")
RUNOFF_HEADER = re.compile(r"([0-9]{4,5}) Q\[mm/day\]")

# EPA Research Report 203, station characteristics and clustering data.
# https://www.epa.ie/publications/research/reports/EPA-RR-203-final-web-3.pdf
CATCHMENT_AREAS_KM2 = {
    "12001": 1030.8,  # Scarawalsh
    "16011": 2143.7,  # Clonmel
    "18003": 1266.7,  # Killavullen
    "20002": 423.7,   # Curranure (listed as Curragheen in Report 203)
    "27002": 511.4,   # Ballycorey; see evidence for the alternative delineation
}


def documented_stations(path):
    stations = sorted(set(GAUGE_LINK.findall(path.read_text(encoding="utf-8-sig"))))
    if not stations:
        raise ValueError("No OPW gauge links found in evidence/river-validation.md")
    return stations


def read_january(source):
    frame = pd.read_csv(source, sep="\t", encoding="cp1252", keep_default_na=False,
                        na_values=[""], dtype={"Date": str})
    if len(frame.columns) < 2 or frame.columns[0] != "Date":
        raise ValueError("Expected Date followed by tab-separated station runoff columns")
    columns = {}
    for column in frame.columns[1:]:
        match = RUNOFF_HEADER.fullmatch(column)
        if not match:
            raise ValueError(f"Unexpected station or runoff unit header: {column!r}")
        columns[column] = match[1].zfill(5)
    if len(set(columns.values())) != len(columns):
        raise ValueError("Duplicate station IDs")
    dates = pd.to_datetime(frame.pop("Date"), format="%d/%m/%Y", errors="raise")
    if dates.isna().any() or dates.duplicated().any():
        raise ValueError("Observed file contains missing or duplicate dates")
    frame.index = pd.DatetimeIndex(dates, name="date")
    return frame.rename(columns=columns).reindex(JANUARY)


def runoff_to_discharge(runoff_mm_day, area_km2):
    return runoff_mm_day * area_km2 / 86.4


def prepare(january, stations, output, overwrite):
    available = set(stations) & set(january.columns)
    excluded = set(stations) - available
    print("Referenced stations in observed file:", ", ".join(sorted(available)) or "none")
    print("Referenced stations absent:", ", ".join(sorted(excluded)) or "none")
    output.mkdir(parents=True, exist_ok=True)
    for station in sorted(available):
        runoff = pd.to_numeric(january[station], errors="raise")
        invalid = runoff.notna() & (~runoff.ge(0) | ~runoff.lt(float("inf")))
        if invalid.any():
            raise ValueError(f"{station}: negative or non-finite runoff at {runoff.index[invalid][0]:%Y-%m-%d}")

        missing = runoff.index[runoff.isna()].strftime("%Y-%m-%d").tolist()
        area = CATCHMENT_AREAS_KM2.get(station)
        area_text = f"{area:g} km^2 (EPA Report 203)" if area is not None else "unverified"
        print(f"{station}: area {area_text}; {len(runoff) - len(missing)}/{len(runoff)} usable; "
              f"missing dates: {', '.join(missing) or 'none'}")
        if area is None or len(missing) == len(runoff):
            print("  Excluded from export: no verified area or no observations")
            continue
        target = output / f"{station}.csv"
        if target.exists() and not overwrite:
            print(f"  Existing {target.name} kept; use --overwrite to replace")
            continue
        discharge = runoff_to_discharge(runoff, area)
        discharge.rename("discharge_m3s").to_csv(target, date_format="%Y-%m-%d", na_rep="")
        print(f"  Wrote {target}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Unmodified Zenodo Observed_Flows.txt")
    parser.add_argument("--overwrite", action="store_true", help="Replace an existing station CSV")
    args = parser.parse_args()
    try:
        if args.source.name.casefold() != "observed_flows.txt":
            raise ValueError("Select the Observed_Flows.txt download")
        with args.source.open("rb") as source:
            digest = hashlib.md5(source.read(), usedforsecurity=False).hexdigest()
        if digest != OBSERVED_MD5:
            raise ValueError("File does not match Zenodo's Observed_Flows.txt checksum; use the unmodified download")
        january = read_january(args.source)
        stations = documented_stations(PROJECT / "evidence" / "river-validation.md")
        prepare(january, stations, PROJECT / "data" / "gauge_csv", args.overwrite)
    except (OSError, ValueError) as error:
        print(f"Gauge preparation failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
