import test from "node:test";
import assert from "node:assert/strict";
import {
    mergeLivingTimeNotes,
    parseLivingTimeNotesExport
} from "./LivingTimeNotes.js";

const validExport = {
    format: "BLINKITA_LIVING_TIME_NOTES",
    schemaVersion: 1,
    source: "BLINKITA 13 standalone calendar",
    exportedAt: "2027-01-01T12:00:00.000Z",
    timezone: "America/Belize",
    notes: {
        day: [{ date: "2027-01-01", text: "A day note." }],
        moon: [{ date: "2027-01-03", text: "A Moon note." }]
    }
};

test("parses the versioned BLINKITA 13 note export", () => {
    const parsed = parseLivingTimeNotesExport(validExport);
    assert.equal(parsed.day.length, 1);
    assert.equal(parsed.moon[0].text, "A Moon note.");
});

test("rejects unsupported formats, invalid dates, duplicates and oversized text", () => {
    assert.throws(() => parseLivingTimeNotesExport({ ...validExport, schemaVersion: 2 }));
    assert.throws(() => parseLivingTimeNotesExport({
        ...validExport,
        notes: { ...validExport.notes, day: [{ date: "2027-02-29", text: "Invalid" }] }
    }));
    assert.throws(() => parseLivingTimeNotesExport({
        ...validExport,
        notes: { ...validExport.notes, day: [
            { date: "2027-01-01", text: "One" },
            { date: "2027-01-01", text: "Two" }
        ] }
    }));
    assert.throws(() => parseLivingTimeNotesExport({
        ...validExport,
        notes: { ...validExport.notes, moon: [{ date: "2027-01-03", text: "x".repeat(2001) }] }
    }));
});

test("merge preserves existing notes and imports only missing dates", () => {
    const parsed = parseLivingTimeNotesExport(validExport);
    const result = mergeLivingTimeNotes({
        day: { "2027-01-01": { text: "Keep the OS version." } },
        moon: {}
    }, parsed);
    assert.equal(result.notes.day["2027-01-01"].text, "Keep the OS version.");
    assert.equal(result.notes.moon["2027-01-03"].text, "A Moon note.");
    assert.equal(result.summary.importedDay, 0);
    assert.equal(result.summary.importedMoon, 1);
    assert.equal(result.summary.skippedDayConflicts, 1);
});
