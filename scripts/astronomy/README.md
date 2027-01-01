# Astronomy event generation

The source JPL Horizons generator is maintained at `scripts/astronomy/generate_planetary_events.py`.

Run from the repository root:

```bash
python scripts/astronomy/generate_planetary_events.py
```

It queries JPL Horizons using the geocentric observer center `500@399`, ICRF apparent RA/Dec, hourly sampling for the Sun and planets, 15-minute sampling for the Moon and one-minute refinement around detected constellation crossings.

The generator reads the reviewed IAU boundary snapshot at `src/core/time/astronomy/data/iau-constellation-bounds.json` and writes a separate candidate file to `artifacts/astronomy/planetary-events-2027.generated.json`. It does not overwrite the runtime dataset. Review and validate a generated candidate before promoting it.

Every candidate records:
- generation timestamp and generator version/revision;
- exact Horizons API endpoint, command IDs and request settings;
- sampling and coverage intervals;
- SHA-256 checksum and feature/constellation counts for the exact boundary dataset used.

The script uses only the Python standard library. It needs outbound network access to the JPL Horizons API when generating a new candidate. The CI regression tests are fully offline and never call JPL.

## USNO Moon phase refresh

Run:

```bash
python scripts/astronomy/sync_usno_moon_phases.py
```

The script queries the official USNO primary-phase API for 54 consecutive phases beginning 2026-12-18. It saves the exact raw response and a normalized candidate with canonical UTC instants, Belize local date/time, API version, retrieval timestamp and SHA-256 checksum. It writes only to `artifacts/astronomy/`; it never overwrites the runtime data snapshot automatically.

The refresh uses the official API documented at https://aa.usno.navy.mil/data/api. The offline tests verify timezone conversion and exact parity with the current 54-event snapshot.
