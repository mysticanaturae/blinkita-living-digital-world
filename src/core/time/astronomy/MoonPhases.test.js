import test from "node:test";
import assert from "node:assert/strict";
import moonPhases2027 from "./data/moon-phases-2027.json" with { type: "json" };
import {
    formatMoonPhaseTime,
    getMoonPhasesForDate,
    getUpcomingMoonPhases,
    normalizeMoonPhase,
    validateMoonPhaseDataset
} from "./MoonPhases.js";

const sample = {
    id: "2027-01-07:new",
    phase: "new",
    date: "2027-01-07",
    time: "14:24",
    utc: "2027-01-07T20:24Z",
    timeZone: "America/Belize"
};

test("Moon phase dataset preserves source local times and UTC instants", () => {
    assert.deepEqual(validateMoonPhaseDataset(moonPhases2027), { valid: true, errors: [] });
    assert.equal(moonPhases2027.events.length, 54);
    assert.equal(moonPhases2027.events[0].utc, "2026-12-24T01:28Z");
    assert.equal(moonPhases2027.events[1].phase, "last_quarter");
    assert.equal(moonPhases2027.events[2].utc, "2027-01-07T20:24Z");
    assert.equal(moonPhases2027.events.at(-1).utc, "2028-01-18T19:26Z");
});

test("date lookup returns only the requested local date", () => {
    assert.equal(getMoonPhasesForDate(moonPhases2027, "2027-01-07")[0].phase, "new");
    assert.equal(getMoonPhasesForDate(moonPhases2027, "2027-01-15")[0].phase, "first_quarter");
    assert.deepEqual(getMoonPhasesForDate(moonPhases2027, "2027-01-08"), []);
    assert.deepEqual(getMoonPhasesForDate(moonPhases2027, "2027-02-30"), []);
});

test("upcoming phases are ordered by their exact UTC instant", () => {
    const phases = getUpcomingMoonPhases(moonPhases2027, "2027-01-01T00:00Z", 3);
    assert.deepEqual(phases.map(event => event.id), [
        "2027-01-07T20:24Z:new", "2027-01-15T20:34Z:first_quarter", "2027-01-22T12:17Z:full"
    ]);
});

test("phase formatting uses the requested display timezone", () => {
    assert.match(formatMoonPhaseTime(sample, { timeZone: "UTC", locale: "en-GB" }), /7 Jan 2027/);
});

test("invalid phase records are rejected", () => {
    assert.equal(normalizeMoonPhase({ ...sample, phase: "quarter" }), null);
    assert.equal(normalizeMoonPhase({ ...sample, utc: "2027-02-30T20:24Z" }), null);
});

test("dataset validation detects local date or time mismatches", () => {
    const invalid = { ...moonPhases2027, events: [
        { ...moonPhases2027.events[1], time: "20:24" }
    ] };
    assert.equal(validateMoonPhaseDataset(invalid).valid, false);
});
