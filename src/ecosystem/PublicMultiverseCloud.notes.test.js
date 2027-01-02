import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLivingTimeNoteIdentity, normalizeLivingTimeNoteInput, normalizeLivingTimeNoteRows } from "./PublicMultiverseCloud.js";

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

test("normalizes direct editor saves with the active account identity", () => {
    assert.deepEqual(
        normalizeLivingTimeNoteInput("day", "2027-01-01", "A quiet morning", "account-a"),
        { user_id: "account-a", note_type: "day", note_date: "2027-01-01", note_text: "A quiet morning" }
    );
    assert.deepEqual(
        normalizeLivingTimeNoteIdentity("moon", "2027-01-02", "account-b"),
        { user_id: "account-b", note_type: "moon", note_date: "2027-01-02" }
    );
});

test("rejects invalid direct-save and delete identities", () => {
    assert.throws(() => normalizeLivingTimeNoteInput("week", "2027-01-01", "Text", "account-a"));
    assert.throws(() => normalizeLivingTimeNoteInput("day", "2027-02-29", "Text", "account-a"));
    assert.throws(() => normalizeLivingTimeNoteInput("day", "2027-01-01", "  ", "account-a"));
    assert.throws(() => normalizeLivingTimeNoteInput("day", "2027-01-01", "x".repeat(2001), "account-a"));
    assert.throws(() => normalizeLivingTimeNoteIdentity("moon", "2027-13-01", "account-a"));
    assert.throws(() => normalizeLivingTimeNoteIdentity("moon", "2027-01-01", ""));
});
