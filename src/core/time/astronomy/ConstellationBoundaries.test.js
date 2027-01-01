import test from "node:test";
import assert from "node:assert/strict";
import constellationBounds from "./data/iau-constellation-bounds.json" with { type: "json" };
import planetaryEvents2027 from "./data/planetary-events-2027.json" with { type: "json" };
import {
    getApparentEclipticLongitude,
    getApparentMotionDirection,
    getConstellationAt,
    isPointInConstellationFeature,
    validateConstellationBoundaryDataset
} from "./ConstellationBoundaries.js";

test("the imported IAU boundary snapshot contains 88 distinct constellations", () => {
    const validation = validateConstellationBoundaryDataset(constellationBounds);
    assert.deepEqual(validation, {
        valid: true,
        errors: [],
        featureCount: 89,
        constellationCount: 88
    });
});

test("RA wrapping produces the same constellation at 0 and 360 degrees", () => {
    assert.equal(
        getConstellationAt(constellationBounds.features, 0, 0),
        getConstellationAt(constellationBounds.features, 360, 0)
    );
});

test("the 88 IAU regions can each be classified from an interior sky position", () => {
    const ids = new Set(constellationBounds.features.map(feature => feature.id));
    const samples = new Map();

    for (let dec = -89.5; dec <= 89.5 && samples.size < ids.size; dec += 1) {
        for (let ra = 0; ra < 360 && samples.size < ids.size; ra += 1) {
            const id = getConstellationAt(constellationBounds.features, ra, dec);
            if (id && !samples.has(id)) samples.set(id, [ra, dec]);
        }
    }

    assert.deepEqual([...samples.keys()].sort(), [...ids].sort());
    for (const [id, [ra, dec]] of samples) {
        const matchingFeature = constellationBounds.features.find(item =>
            item.id === id && isPointInConstellationFeature(item, ra, dec)
        );
        assert.ok(matchingFeature);
        assert.equal(getConstellationAt(constellationBounds.features, ra, dec), id);
    }
});

test("invalid sky coordinates are rejected", () => {
    assert.equal(getConstellationAt(constellationBounds.features, NaN, 0), null);
    assert.equal(getConstellationAt(constellationBounds.features, 0, 91), null);
    assert.equal(isPointInConstellationFeature(constellationBounds.features[0], 0, -91), false);
});

test("apparent ecliptic longitude and direction are normalized across zero degrees", () => {
    const previous = { raDeg: 359.9, decDeg: 0 };
    const current = { raDeg: 0.1, decDeg: 0 };
    assert.ok(getApparentEclipticLongitude(0, 0) >= 0);
    assert.ok(getApparentEclipticLongitude(0, 0) < 360);
    assert.equal(getApparentMotionDirection(previous, current), "direct");
    assert.equal(getApparentMotionDirection(current, previous), "retrograde");
});

test("all 278 ephemeris event coordinates resolve to one of their recorded boundary regions", () => {
    const mismatches = planetaryEvents2027.events
        .map(event => ({
            body: event.body,
            utc: event.utc,
            recordedFrom: event.from,
            recordedTo: event.to,
            classified: getConstellationAt(
                constellationBounds.features,
                event.raDeg,
                event.decDeg
            )
        }))
        .filter(event => ![event.recordedFrom, event.recordedTo].includes(event.classified));

    assert.deepEqual(mismatches, []);
});
