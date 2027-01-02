import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLivingTimeNoteRows } from "./PublicMultiverseCloud.js";

test("normalizes day and Moon notes with authenticated account ownership", () => {
    assert.deepEqual(normalizeLivingTimeNoteRows({ day: [{ date: "2027-01-01", text: "Day" }], moon: [{ date: "2027-01-02", text: "Moon" }] }, "user-123"), [
        { user_id: "user-123", note_type: "day", note_date: "2027-01-01", note_text: "Day" },
        { user_id: "user-123", note_type: "moon", note_date: "2027-01-02", note_text: "Moon" }
    ]);
});

test("rejects missing ownership, invalid dates and oversized note text", () => {
    assert.throws(() => normalizeLivingTimeNoteRows({ day: [] }, ""));
    assert.throws(() => normalizeLivingTimeNoteRows({ day: [{ date: "2027-02-29", text: "Invalid" }] }, "user-123"));
    assert.throws(() => normalizeLivingTimeNoteRows({ moon: [{ date: "2027-01-01", text: "x".repeat(2001) }] }, "user-123"));
});

test("rejects malformed note collections and blank text", () => {
    assert.throws(() => normalizeLivingTimeNoteRows({ day: {} }, "user-123"));
    assert.throws(() => normalizeLivingTimeNoteRows({ day: [{ date: "2027-01-01", text: "  " }] }, "user-123"));
});
