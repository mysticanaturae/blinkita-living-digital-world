import test from "node:test";
import assert from "node:assert/strict";

import planetaryEvents2027 from "./data/planetary-events-2027.json" with { type: "json" };
import { BLINKITA_13_CALENDAR } from "./Blinkita13Calendar.js";

import {
    formatAstronomicalEventTime,
    getAstronomicalEventsForDate,
    getUpcomingAstronomicalEvents,
    normalizeAstronomicalEvent,
    validateAstronomicalDataset
} from "./AstronomicalEvents.js";

const event = {
    body: "sun",
    bodyName: "Sonce",
    date: "2027-06-21",
    time: "21:28",
    utc: "2027-06-22T03:28Z",
    from: "Tau",
    to: "Gem",
    direction: "direct",
    raDeg: 90.1535367,
    decDeg: 23.4355678
};

const dataset = {
    schemaVersion: 1,
    period: { start: "2026-12-18", end: "2027-12-17" },
    timeZone: "America/Belize",
    source: "JPL Horizons geocentric apparent ephemerides + IAU Delporte constellation boundaries",
    coordinateFrame: "ICRF inertial apparent RA/Dec (J2000 boundary frame)",
    sampling: { standard: "1 h", moon: "15 min", crossingRefinement: "1 m" },
    status: "generated_from_jpl_horizons",
    events: [event]
};

test("astronomical events retain UTC instants and stable identities", () => {
    const normalized = normalizeAstronomicalEvent(event);

    assert.equal(normalized.id, "sun:2027-06-22T03:28Z:Tau:Gem");
    assert.equal(normalized.utc, "2027-06-22T03:28Z");
    assert.equal(normalized.date, "2027-06-21");
    assert.equal(normalized.time, "21:28");
});

test("dataset validation checks that local display values agree with UTC", () => {
    assert.deepEqual(validateAstronomicalDataset(dataset), { valid: true, errors: [] });

    const invalid = {
        ...dataset,
        events: [{ ...event, time: "03:28" }]
    };
    assert.equal(validateAstronomicalDataset(invalid).valid, false);
});

test("date lookup uses the requested timezone rather than the machine timezone", () => {
    assert.equal(getAstronomicalEventsForDate(dataset, "2027-06-21").length, 1);
    assert.equal(getAstronomicalEventsForDate(dataset, "2027-06-22").length, 0);
    assert.equal(getAstronomicalEventsForDate(dataset, "2027-06-22", "UTC").length, 1);
});

test("upcoming event lookup returns future transitions in chronological order", () => {
    const second = {
        ...event,
        body: "venus",
        bodyName: "Venera",
        utc: "2027-06-23T03:28Z",
        date: "2027-06-22",
        time: "21:28",
        from: "Gem",
        to: "Cnc"
    };
    const source = { ...dataset, events: [second, event] };

    const upcoming = getUpcomingAstronomicalEvents(
        source,
        new Date("2027-06-22T00:00:00Z"),
        2
    );

    assert.deepEqual(upcoming.map(item => item.body), ["sun", "venus"]);
});

test("event time can be formatted in another display timezone", () => {
    assert.match(formatAstronomicalEventTime(event, {
        timeZone: "UTC",
        locale: "en-GB"
    }), /22 Jun 2027/);
});

test("the imported 2027 ephemeris snapshot validates all published events", () => {
    const validation = validateAstronomicalDataset(planetaryEvents2027);

    assert.deepEqual(validation, { valid: true, errors: [] });
    assert.equal(planetaryEvents2027.events.length, 278);

    const solarIngresses = planetaryEvents2027.events.filter(item => item.body === "sun");
    assert.equal(solarIngresses.length, 13);

    for (const period of BLINKITA_13_CALENDAR.periods) {
        const ingress = solarIngresses.find(item => item.to === period.constellationId);
        assert.ok(ingress, `Missing Sun ingress into ${period.constellationId}`);
        assert.equal(ingress.utc, period.sunIngressUtc);
        assert.equal(ingress.date, period.startDate);
    }
});

test("dataset UTC coverage boundaries are validated when supplied", () => {
    const covered = {
        ...dataset,
        period: {
            ...dataset.period,
            startUtc: "2026-12-18T06:00Z",
            endExclusiveUtc: "2027-12-18T06:00Z"
        }
    };
    assert.equal(validateAstronomicalDataset(covered).valid, true);
    assert.equal(validateAstronomicalDataset({
        ...covered,
        period: { ...covered.period, endExclusiveUtc: "2026-12-18T06:00Z" }
    }).valid, false);
});

test("optional generation provenance is validated when supplied", () => {
    const provenance = {
        generatedAtUtc: "2027-01-01T12:00:00Z",
        generator: { name: "BLINKITA 13 generator", version: "1.1.0", revision: "abc123" },
        jplHorizons: {
            apiUrl: "https://ssd.jpl.nasa.gov/api/horizons.api",
            observerCenter: "500@399",
            ephemerisType: "OBSERVER",
            quantities: "45",
            referenceSystem: "ICRF",
            angleFormat: "DEG",
            apparent: "AIRLESS",
            timeDigits: "MINUTES",
            extraPrecision: true,
            standardSampling: "1 h",
            moonSampling: "15 min",
            crossingRefinement: "1 m",
            startUtc: "2026-12-18T06:00Z",
            stopUtc: "2027-12-18T06:00Z"
        },
        boundaryDataset: {
            file: "src/core/time/astronomy/data/iau-constellation-bounds.json",
            sha256: "a".repeat(64),
            featureCount: 89,
            distinctConstellationIds: 88
        }
    };
    assert.deepEqual(
        validateAstronomicalDataset({ ...dataset, generation: provenance }),
        { valid: true, errors: [] }
    );
    assert.equal(validateAstronomicalDataset({
        ...dataset,
        generation: {
            ...provenance,
            boundaryDataset: { ...provenance.boundaryDataset, sha256: "not-a-checksum" }
        }
    }).valid, false);
});

test("invalid astronomical records are not normalized", () => {
    assert.equal(normalizeAstronomicalEvent({ ...event, raDeg: 360 }), null);
    assert.equal(normalizeAstronomicalEvent({ ...event, utc: "2027-02-30T03:28Z" }), null);
});
