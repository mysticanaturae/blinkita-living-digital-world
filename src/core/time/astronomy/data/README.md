# BLINKITA 13 astronomical event snapshot

This directory contains the 2027 planetary and lunar constellation-ingress dataset copied unchanged from:

- Repository: `mysticanaturae/blinkita13-calendar2027`
- Source path: `data/planetary-events-2027.json`
- Source blob SHA: `558ce0479e5429e9518333eda816dec8c5e11e3f`
- Coverage: 2026-12-18 through 2027-12-17
- Display timezone in source records: `America/Belize`
- Source: JPL Horizons geocentric apparent ephemerides + IAU Delporte constellation boundaries

The JSON snapshot is retained as source data. Do not edit individual event records by hand. Regeneration and provenance improvements belong in a separately reviewed data-generation workflow. The full 278-event snapshot is covered by the astronomical dataset regression test.

Known provenance gaps in the source snapshot: it does not record a generation timestamp, exact request-parameter snapshot, boundary-dataset checksum/version or generator revision. These must be added before automated refreshes are treated as a production data pipeline.
