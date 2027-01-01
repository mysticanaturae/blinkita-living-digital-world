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
