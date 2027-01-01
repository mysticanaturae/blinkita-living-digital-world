const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\dZ$/;

function isValidDateKey(value) {
    if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function getLocalParts(utc, timeZone) {
    const date = new Date(utc);
    if (Number.isNaN(date.getTime())) return null;
    try {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone, year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hourCycle: "h23"
        }).formatToParts(date);
        return Object.fromEntries(parts.map(part => [part.type, part.value]));
    } catch {
        return null;
    }
}

export function normalizeMoonPhase(event) {
    if (!event || typeof event !== "object") return null;
    if (
        !["new", "first_quarter", "full", "last_quarter"].includes(event.phase)
        || !isValidDateKey(event.date)
        || !TIME_PATTERN.test(event.time)
        || typeof event.utc !== "string"
        || !UTC_PATTERN.test(event.utc)
        || !isValidDateKey(event.utc.slice(0, 10))
        || Number.isNaN(Date.parse(event.utc))
        || typeof event.id !== "string"
        || !event.id
    ) return null;

    return Object.freeze({
        id: event.id,
        phase: event.phase,
        date: event.date,
        time: event.time,
        utc: event.utc,
        timeZone: event.timeZone || "America/Belize"
    });
}

export function validateMoonPhaseDataset(dataset) {
    const errors = [];
    if (!dataset || typeof dataset !== "object") {
        return { valid: false, errors: ["Moon phase dataset is missing."] };
    }
    if (dataset.schemaVersion !== 1) errors.push("Unsupported Moon phase dataset schema version.");
    if (typeof dataset.timeZone !== "string" || !dataset.timeZone) errors.push("Moon phase timezone is missing.");
    if (!dataset.source || typeof dataset.source.name !== "string" || !dataset.source.name) {
        errors.push("Moon phase source attribution is missing.");
    }
    if (!dataset.period || !isValidDateKey(dataset.period.start) || !isValidDateKey(dataset.period.end)) {
        errors.push("Moon phase coverage period is invalid.");
    }
    if (!Array.isArray(dataset.events)) {
        errors.push("Moon phase events must be an array.");
        return { valid: false, errors };
    }
    const ids = new Set();
    for (const [index, raw] of dataset.events.entries()) {
        const event = normalizeMoonPhase(raw);
        if (!event) {
            errors.push(`Moon phase event ${index} has an invalid shape.`);
            continue;
        }
        if (ids.has(event.id)) errors.push(`Duplicate Moon phase event: ${event.id}.`);
        ids.add(event.id);
        const local = getLocalParts(event.utc, dataset.timeZone);
        if (!local) {
            errors.push(`Moon phase event ${event.id} cannot be converted to the dataset timezone.`);
            continue;
        }
        const localDate = `${local.year}-${local.month}-${local.day}`;
        const localTime = `${local.hour}:${local.minute}`;
        if (event.date !== localDate || event.time !== localTime) {
            errors.push(`Moon phase event ${event.id} does not match its declared local date/time.`);
        }
    }
    return { valid: errors.length === 0, errors };
}

export function getMoonPhasesForDate(dataset, dateKey) {
    if (!dataset || !Array.isArray(dataset.events) || !isValidDateKey(dateKey)) return [];
    return dataset.events.map(normalizeMoonPhase).filter(Boolean)
        .filter(event => event.date === dateKey)
        .sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc));
}

export function getUpcomingMoonPhases(dataset, fromInstant = new Date(), limit = 4) {
    if (!dataset || !Array.isArray(dataset.events)) return [];
    const fromTime = fromInstant instanceof Date ? fromInstant.getTime() : Date.parse(fromInstant);
    if (!Number.isFinite(fromTime) || !Number.isInteger(limit) || limit < 1) return [];
    return dataset.events.map(normalizeMoonPhase).filter(Boolean)
        .filter(event => Date.parse(event.utc) >= fromTime)
        .sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc))
        .slice(0, limit);
}

export function formatMoonPhaseTime(event, {
    timeZone = "America/Belize",
    locale = "en-US"
} = {}) {
    const normalized = normalizeMoonPhase(event);
    if (!normalized) return null;
    return new Intl.DateTimeFormat(locale, {
        timeZone, dateStyle: "medium", timeStyle: "short"
    }).format(new Date(normalized.utc));
}
