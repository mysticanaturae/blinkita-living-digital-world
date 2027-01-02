const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealDateKey(value) {
    if (typeof value !== "string" || !DATE_KEY_PATTERN.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function validateNoteList(value, category) {
    if (!Array.isArray(value)) {
        throw new TypeError(`The ${category} notes section must be an array.`);
    }
    const seen = new Set();
    return value.map((entry, index) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            throw new TypeError(`Invalid ${category} note at position ${index + 1}.`);
        }
        if (!isRealDateKey(entry.date)) {
            throw new TypeError(`Invalid date in ${category} note at position ${index + 1}.`);
        }
        if (seen.has(entry.date)) {
            throw new TypeError(`Duplicate ${category} note for ${entry.date}.`);
        }
        if (typeof entry.text !== "string" || !entry.text.trim() || entry.text.length > 2000) {
            throw new TypeError(`Invalid text in ${category} note for ${entry.date}.`);
        }
        seen.add(entry.date);
        return { date: entry.date, text: entry.text };
    });
}

export function parseLivingTimeNotesExport(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new TypeError("The selected file is not a BLINKITA Living Time export.");
    }
    if (payload.format !== "BLINKITA_LIVING_TIME_NOTES" || payload.schemaVersion !== 1) {
        throw new TypeError("Unsupported file format or schema version.");
    }
    if (!payload.notes || typeof payload.notes !== "object" || Array.isArray(payload.notes)) {
        throw new TypeError("The export does not contain a valid notes section.");
    }
    if (payload.source !== "BLINKITA 13 standalone calendar") {
        throw new TypeError("The file does not identify the BLINKITA 13 source calendar.");
    }
    return Object.freeze({
        source: payload.source,
        exportedAt: typeof payload.exportedAt === "string" ? payload.exportedAt : null,
        day: validateNoteList(payload.notes.day, "day"),
        moon: validateNoteList(payload.notes.moon, "Moon")
    });
}

export function mergeLivingTimeNotes(existing = {}, incoming) {
    const current = {
        day: existing?.day && typeof existing.day === "object" ? existing.day : {},
        moon: existing?.moon && typeof existing.moon === "object" ? existing.moon : {}
    };
    const next = {
        day: { ...current.day },
        moon: { ...current.moon }
    };
    const summary = {
        importedDay: 0,
        importedMoon: 0,
        skippedDayConflicts: 0,
        skippedMoonConflicts: 0
    };

    for (const [category, counter, conflictCounter] of [
        ["day", "importedDay", "skippedDayConflicts"],
        ["moon", "importedMoon", "skippedMoonConflicts"]
    ]) {
        for (const note of incoming[category]) {
            if (Object.prototype.hasOwnProperty.call(next[category], note.date)) {
                summary[conflictCounter] += 1;
                continue;
            }
            next[category][note.date] = {
                text: note.text,
                source: "BLINKITA 13 standalone calendar",
                importedAt: new Date().toISOString()
            };
            summary[counter] += 1;
        }
    }

    return { notes: next, summary };
}


/**
 * Select imported notes that do not overwrite an existing local or account note.
 * Existing records win independently for each note category and date.
 */
export function selectNonConflictingLivingTimeNotes(incoming, ...existingCollections) {
    const selected = { day: [], moon: [] };
    for (const category of ["day", "moon"]) {
        const collections = existingCollections.map(value => value?.[category] || {});
        for (const note of incoming?.[category] || []) {
            const conflict = collections.some(collection =>
                Object.prototype.hasOwnProperty.call(collection, note.date)
            );
            if (!conflict) selected[category].push(note);
        }
    }
    return selected;
}
