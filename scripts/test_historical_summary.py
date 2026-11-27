"""Tests for River Watch historical processing. Run from the project root."""

import math
import unittest

import pandas as pd

from build_historical_summary import (
    BASELINE, DISCHARGE_UNIT, EXTENSION, baseline_statistics, decode_location,
    rank_towns, sorted_p99, winter_events, winter_summary,
)


class HistoricalTests(unittest.TestCase):
    def test_percentiles_and_independent_check(self):
        values = pd.Series([0.0, 10.0, 20.0, 30.0, float("nan")])
        stats = baseline_statistics(values)
        self.assertEqual(stats["valid_count"], 4)
        self.assertEqual(stats["missing_count"], 1)
        self.assertEqual(stats["completeness_pct"], 80)
        self.assertFalse(stats["baseline_complete"])
        self.assertAlmostEqual(stats["p95_m3s"], 28.5)
        self.assertAlmostEqual(stats["p99_m3s"], 29.7)
        self.assertAlmostEqual(sorted_p99(values), stats["p99_m3s"])
        self.assertIsNone(baseline_statistics(pd.Series([float("nan")]))["p99_m3s"])

    def test_duplicate_dates_rejected(self):
        point = {"latitude": 52.375, "longitude": -7.674988}
        payload = dict(point, daily_units={"river_discharge": DISCHARGE_UNIT},
                       daily={"time": ["2020-01-01", "2020-01-01"], "river_discharge": [2, 3]})
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            decode_location(payload, point, ["2020-01-01", "2020-01-02"])

    def test_absent_null_and_negative_values(self):
        point = {"latitude": 52.375, "longitude": -7.674988}
        days = ["2020-01-01", "2020-01-02", "2020-01-03", "2020-01-04"]
        payload = dict(point, daily_units={"river_discharge": DISCHARGE_UNIT},
                       daily={"time": days[:3], "river_discharge": [0, None, -1]})
        values, checks = decode_location(payload, point, days)
        self.assertEqual(values, {days[0]: 0})
        self.assertEqual(checks["absent_dates"], 1)
        self.assertEqual(checks["null_values"], 1)
        self.assertEqual(checks["invalid_values"], 1)
        payload["daily_units"]["river_discharge"] = "m"
        with self.assertRaisesRegex(ValueError, "units"):
            decode_location(payload, point, days)

    def test_winter_bounds_and_consecutive_days(self):
        days = pd.date_range("2019-09-30", "2020-04-01")
        values = pd.Series(0.0, index=days)
        values.loc["2019-09-30":"2019-10-02"] = 10
        values.loc["2020-02-28":"2020-03-01"] = 12
        values.loc["2020-03-31":"2020-04-01"] = 11
        self.assertEqual(winter_events(values, 2019, 10)["event_count"], 3)
        self.assertEqual(winter_events(values, 2019, 10)["expected_days"], 183)
        values = values.drop(pd.Timestamp("2020-02-29"))
        result = winter_events(values, 2019, 10)
        self.assertEqual(result["missing_dates"], ["2020-02-29"])
        self.assertIsNone(result["event_count"])
        self.assertEqual(result["observed_high_flow_segments"], 4)

    def test_last_winter_requires_2025_and_complete_baseline(self):
        self.assertEqual(len(BASELINE), 3653)
        self.assertEqual(8 * len(BASELINE), 29224)
        baseline = pd.Series(1.0, index=BASELINE)
        stats = baseline_statistics(baseline)
        self.assertTrue(math.isclose(stats["p99_m3s"], 1))
        result = winter_summary(baseline, stats)
        self.assertEqual(len(result["winters"]), 9)
        self.assertEqual(result["first_four_events"], 4)
        self.assertEqual(result["winters"][-1]["missing_days"], 90)
        self.assertIsNone(result["last_four_events"])
        self.assertIsNone(result["last_four_had_more"])
        self.assertIsNone(result["total_events"])
        complete = pd.concat([baseline, pd.Series(1.0, index=EXTENSION)])
        self.assertEqual(winter_summary(complete, stats)["total_events"], 9)
        self.assertIsNone(winter_summary(complete, {"baseline_complete": False})["p99_threshold_m3s"])

    def test_ranking_ties_and_incomplete_town(self):
        rows = [{"town": "A", "total_events": 9}, {"town": "B", "total_events": 9},
                {"town": "C", "total_events": 8}]
        self.assertEqual(rank_towns(rows)["towns"], ["A", "B"])
        rows[2]["total_events"] = None
        self.assertEqual(rank_towns(rows)["status"], "incomplete")
        self.assertIsNone(rank_towns(rows)["most_events"])


if __name__ == "__main__":
    unittest.main()
