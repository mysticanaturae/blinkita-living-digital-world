# BLINKITA 13 IAU constellation boundary snapshot

- Source repository: `mysticanaturae/blinkita13-calendar2027`
- Source branch: `blinkita13-development`
- Source file: `data/iau-constellation-bounds.json`
- Source blob SHA: `f04e3c41a2df40b549073b9bfd9ec296d07796da`
- Dataset: GeoJSON FeatureCollection
- Geometry: 89 polygon features representing 88 distinct IAU constellation identifiers
- Coordinate frame: J2000 right ascension / declination boundary coordinates
- Upstream attribution: d3-celestial; Davenhall & Leggett (1989), catalogue VI/49; Delporte (1930) boundaries adopted by the IAU

The 89 feature count is intentional: a constellation can be represented by more than one polygon feature. Validation must use the 88 distinct constellation IDs, not assume that feature count equals constellation count.

The snapshot is copied unchanged. The consumer module ports the standalone generator's RA-wrap, polygon-with-holes and MultiPolygon point-in-region logic, plus the apparent ecliptic longitude calculation used to infer direct/retrograde direction.

Do not regenerate or edit these boundaries by hand. Keep source licensing and attribution alongside any future updates.
