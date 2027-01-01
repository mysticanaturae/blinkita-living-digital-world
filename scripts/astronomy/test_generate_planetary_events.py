"""Offline regression tests for the JPL / IAU ephemeris generator."""
import json
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_planetary_events as generator  # noqa: E402

BOUNDARIES = json.loads(
    (ROOT / "src/core/time/astronomy/data/iau-constellation-bounds.json").read_text(encoding="utf-8")
)
EVENTS = json.loads(
    (ROOT / "src/core/time/astronomy/data/planetary-events-2027.json").read_text(encoding="utf-8")
)


class AstronomyGeneratorTests(unittest.TestCase):
    def test_boundary_snapshot_has_88_distinct_iau_constellations(self):
        self.assertEqual(len(BOUNDARIES["features"]), 89)
        self.assertEqual(len({feature["id"] for feature in BOUNDARIES["features"]}), 88)

    def test_all_278_reference_event_positions_match_the_recorded_boundary_pair(self):
        mismatches = []
        for event in EVENTS["events"]:
            classified = generator.constellation_at(
                BOUNDARIES["features"], event["raDeg"], event["decDeg"]
            )
            if classified not in (event["from"], event["to"]):
                mismatches.append((event["body"], event["utc"], event["from"], event["to"], classified))
        self.assertEqual(mismatches, [])

    def test_ra_wrap_and_dateline_polygon(self):
        self.assertEqual(generator.wrap_ra(360), 0)
        self.assertEqual(generator.wrap_ra(-180), -180)
        polygon = [[
            [170, -10], [-170, -10], [-170, 10], [170, 10], [170, -10]
        ]]
        feature = {"id": "DATELINE", "geometry": {"type": "Polygon", "coordinates": polygon}}
        self.assertTrue(generator.contains(feature, 180, 0))
        self.assertTrue(generator.contains(feature, -180, 0))
        self.assertFalse(generator.contains(feature, 0, 0))

    def test_polygon_holes_are_excluded(self):
        outer = [[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]
        hole = [[-2, -2], [2, -2], [2, 2], [-2, 2], [-2, -2]]
        feature = {"id": "TEST", "geometry": {"type": "Polygon", "coordinates": [outer, hole]}}
        self.assertTrue(generator.contains(feature, 5, 0))
        self.assertFalse(generator.contains(feature, 0, 0))

    def test_horizons_response_parser_reads_ra_dec_from_ephemeris_rows(self):
        payload = {
            "result": """$$SOE
2027-Jan-01 00:00, 2461400.500000, 12.345678, -45.678901
$$EOE"""
        }
        rows = generator.parse_horizons_response(payload)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0][0], datetime(2027, 1, 1, 0, 0, tzinfo=timezone.utc))
        self.assertAlmostEqual(rows[0][1], 12.345678)
        self.assertAlmostEqual(rows[0][2], -45.678901)

    def test_event_record_preserves_utc_and_belize_local_time(self):
        stamp = datetime(2027, 1, 1, 6, 0, tzinfo=timezone.utc)
        event = generator.event_record(
            ("sun", "Sonce", "10"), stamp, 280.0, -20.0, "Sgr", "Cap", "direct"
        )
        self.assertEqual(event["utc"], "2027-01-01T06:00Z")
        self.assertEqual(event["date"], "2027-01-01")
        self.assertEqual(event["time"], "00:00")

    def test_ecliptic_longitude_and_apparent_direction(self):
        self.assertGreaterEqual(generator.ecliptic_longitude(0, 0), 0)
        self.assertLess(generator.ecliptic_longitude(0, 0), 360)
        previous = (None, 359.9, 0.0)
        current = (None, 0.1, 0.0)
        self.assertEqual(generator.apparent_direction(previous, current), "direct")
        self.assertEqual(generator.apparent_direction(current, previous), "retrograde")


if __name__ == "__main__":
    unittest.main()
