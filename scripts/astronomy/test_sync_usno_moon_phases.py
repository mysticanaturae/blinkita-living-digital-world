"""Offline tests for the USNO primary Moon phase synchronizer."""
import hashlib
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sync_usno_moon_phases as sync  # noqa: E402

CURRENT = json.loads(
    (ROOT / "src/core/time/astronomy/data/moon-phases-2027.json").read_text(encoding="utf-8")
)


class UsnoMoonPhaseTests(unittest.TestCase):
    def test_usno_utc_is_converted_to_belize_local_date_and_time(self):
        payload = {
            "apiversion": "4.0.1",
            "phasedata": [
                {"phase": "New Moon", "year": 2027, "month": 1, "day": 7, "time": "20:24"},
                {"phase": "Last Quarter", "year": 2027, "month": 2, "day": 28, "time": "05:16"},
            ],
        }
        result = sync.normalize_usno_response(
            payload, "2027-01-01", 2, hashlib.sha256(b"fixture").hexdigest(),
            "2027-01-01T00:00:00Z"
        )
        self.assertEqual(result["events"][0]["date"], "2027-01-07")
        self.assertEqual(result["events"][0]["time"], "14:24")
        self.assertEqual(result["events"][1]["date"], "2027-02-27")
        self.assertEqual(result["events"][1]["time"], "23:16")
        self.assertEqual(result["events"][1]["phase"], "last_quarter")

    def test_normalizer_round_trips_the_54_event_runtime_snapshot(self):
        phase_names = {
            "new": "New Moon",
            "first_quarter": "First Quarter",
            "full": "Full Moon",
            "last_quarter": "Last Quarter",
        }
        phasedata = []
        for event in CURRENT["events"]:
            date, time = event["utc"][:10], event["utc"][11:16]
            year, month, day = map(int, date.split("-"))
            phasedata.append({
                "phase": phase_names[event["phase"]],
                "year": year,
                "month": month,
                "day": day,
                "time": time,
            })
        payload = {"apiversion": "4.0.1", "phasedata": phasedata}
        result = sync.normalize_usno_response(
            payload, "2026-12-18", len(phasedata),
            hashlib.sha256(b"runtime-fixture").hexdigest(),
            "2027-01-01T00:00:00Z"
        )
        self.assertEqual(result["events"], CURRENT["events"])
        self.assertEqual(len(result["events"]), 54)

    def test_api_errors_and_incomplete_responses_are_rejected(self):
        digest = hashlib.sha256(b"fixture").hexdigest()
        with self.assertRaises(RuntimeError):
            sync.normalize_usno_response({"error": "bad request"}, "2027-01-01", 1, digest)
        with self.assertRaises(ValueError):
            sync.normalize_usno_response({"phasedata": []}, "2027-01-01", 1, digest)

    def test_unknown_phase_and_invalid_dates_are_rejected(self):
        digest = hashlib.sha256(b"fixture").hexdigest()
        payload = {"phasedata": [
            {"phase": "Blue Moon", "year": 2027, "month": 1, "day": 7, "time": "20:24"}
        ]}
        with self.assertRaises(ValueError):
            sync.normalize_usno_response(payload, "2027-01-01", 1, digest)


if __name__ == "__main__":
    unittest.main()
