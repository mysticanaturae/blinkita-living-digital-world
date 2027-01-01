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

function getZonedParts(value, timeZone) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    try {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(date);
        return Object.fromEntries(parts.map(part => [part.type, part.value]));
    } catch {
        return null;
    }
}

export function normalizeAstronomicalEvent(event) {
    if (!event || typeof event !== "object") return null;

    const utcIsValid = typeof event.utc === "string"
        && UTC_PATTERN.test(event.utc)
        && isValidDateKey(event.utc.slice(0, 10))
        && !Number.isNaN(Date.parse(event.utc));

    if (
        typeof event.body !== "string"
        || !event.body
        || typeof event.bodyName !== "string"
        || !event.bodyName
        || !isValidDateKey(event.date)
        || !TIME_PATTERN.test(event.time)
        || !utcIsValid
        || typeof event.from !== "string"
        || !event.from
        || typeof event.to !== "string"
        || !event.to
        || !["direct", "retrograde"].includes(event.direction)
        || !Number.isFinite(event.raDeg)
        || event.raDeg < 0
        || event.raDeg >= 360
        || !Number.isFinite(event.decDeg)
        || event.decDeg < -90
        || event.decDeg > 90
    ) {
        return null;
    }

    return Object.freeze({
        id: [event.body, event.utc, event.from, event.to].join(":"),
        body: event.body,
        bodyName: event.bodyName,
        date: event.date,
        time: event.time,
        utc: event.utc,
        from: event.from,
        to: event.to,
        direction: event.direction,
        raDeg: event.raDeg,
        decDeg: event.decDeg
    });
}

export function validateAstronomicalDataset(dataset) {
    const errors = [];

    if (!dataset || typeof dataset !== "object") {
        return { valid: false, errors: ["Astronomical dataset is missing."] };
    }

    if (dataset.schemaVersion !== 1) errors.push("Unsupported astronomical dataset schema version.");
    if (dataset.status !== "generated_from_jpl_horizons") errors.push("Dataset is not marked as generated from JPL Horizons.");
    if (typeof dataset.timeZone !== "string" || !dataset.timeZone) errors.push("Dataset timezone is missing.");
    if (typeof dataset.source !== "string" || !dataset.source) errors.push("Dataset source is missing.");
    if (typeof dataset.coordinateFrame !== "string" || !dataset.coordinateFrame) errors.push("Coordinate frame is missing.");
    if (!dataset.sampling || typeof dataset.sampling !== "object") errors.push("Sampling provenance is missing.");
    if (dataset.generation !== undefined) {
        const generation = dataset.generation;
        const horizons = generation?.jplHorizons;
        const boundary = generation?.boundaryDataset;
        if (
            typeof generation?.generatedAtUtc !== "string"
            || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(generation.generatedAtUtc)
            || Number.isNaN(Date.parse(generation.generatedAtUtc))
        ) errors.push("Generation timestamp is invalid.");
        if (
            typeof generation?.generator?.name !== "string"
            || !generation.generator.name
            || typeof generation.generator.version !== "string"
            || !generation.generator.version
        ) errors.push("Generator identity and version are missing.");
        if (
            typeof horizons?.apiUrl !== "string"
            || !horizons.apiUrl.startsWith("https://ssd.jpl.nasa.gov/api/horizons.api")
            || horizons.observerCenter !== "500@399"
            || horizons.ephemerisType !== "OBSERVER"
            || horizons.quantities !== "45"
            || horizons.referenceSystem !== "ICRF"
            || horizons.angleFormat !== "DEG"
            || horizons.apparent !== "AIRLESS"
            || horizons.timeDigits !== "MINUTES"
            || horizons.extraPrecision !== true
            || typeof horizons.standardSampling !== "string"
            || typeof horizons.moonSampling !== "string"
            || typeof horizons.crossingRefinement !== "string"
            || !UTC_PATTERN.test(horizons.startUtc)
            || !UTC_PATTERN.test(horizons.stopUtc)
        ) errors.push("JPL Horizons request provenance is incomplete or invalid.");
        if (
            typeof boundary?.file !== "string"
            || !/^[a-f0-9]{64}$/i.test(boundary.sha256 || "")
            || !Number.isInteger(boundary.featureCount)
            || boundary.featureCount < 88
            || boundary.distinctConstellationIds !== 88
        ) errors.push("IAU boundary dataset provenance is incomplete or invalid.");
    }
    if (!dataset.period || !isValidDateKey(dataset.period.start) || !isValidDateKey(dataset.period.end)) {
        errors.push("Dataset coverage period is invalid.");
    } else if (
        dataset.period.startUtc !== undefined
        || dataset.period.endExclusiveUtc !== undefined
    ) {
        if (
            !UTC_PATTERN.test(dataset.period.startUtc)
            || !UTC_PATTERN.test(dataset.period.endExclusiveUtc)
            || Date.parse(dataset.period.endExclusiveUtc) <= Date.parse(dataset.period.startUtc)
        ) errors.push("Dataset UTC coverage boundaries are invalid.");
    }
    if (!Array.isArray(dataset.events)) {
        errors.push("Dataset events must be an array.");
        return { valid: false, errors };
    }

    const ids = new Set();
    dataset.events.forEach((rawEvent, index) => {
        const event = normalizeAstronomicalEvent(rawEvent);
        if (!event) {
            errors.push(`Event ${index} has an invalid shape or coordinate.`);
            return;
        }

        if (ids.has(event.id)) errors.push(`Duplicate event: ${event.id}.`);
        ids.add(event.id);

        const local = getZonedParts(event.utc, dataset.timeZone);
        if (!local) {
            errors.push(`Event ${event.id} cannot be converted to the dataset timezone.`);
        } else {
            const localDate = `${local.year}-${local.month}-${local.day}`;
            const localTime = `${local.hour}:${local.minute}`;
            if (event.date !== localDate || event.time !== localTime) {
                errors.push(`Event ${event.id} does not match its declared local date/time.`);
            }
        }
    });

    return { valid: errors.length === 0, errors };
}

export function getAstronomicalEventsForDate(dataset, dateKey, timeZone = dataset?.timeZone) {
    if (!dataset || !Array.isArray(dataset.events) || !isValidDateKey(dateKey) || !timeZone) {
        return [];
    }

    return dataset.events
        .map(normalizeAstronomicalEvent)
        .filter(Boolean)
        .filter(event => {
            const local = getZonedParts(event.utc, timeZone);
            return local && `${local.year}-${local.month}-${local.day}` === dateKey;
        })
        .sort((left, right) => Date.parse(left.utc) - Date.parse(right.utc));
}

export function getUpcomingAstronomicalEvents(dataset, fromInstant = new Date(), limit = 5) {
    if (!dataset || !Array.isArray(dataset.events)) return [];

    const fromTime = fromInstant instanceof Date
        ? fromInstant.getTime()
        : Date.parse(fromInstant);
    if (!Number.isFinite(fromTime) || !Number.isInteger(limit) || limit < 1) return [];

    return dataset.events
        .map(normalizeAstronomicalEvent)
        .filter(Boolean)
        .filter(event => Date.parse(event.utc) >= fromTime)
        .sort((left, right) => Date.parse(left.utc) - Date.parse(right.utc))
        .slice(0, limit);
}

export function formatAstronomicalEventTime(event, {
    timeZone = "America/Belize",
    locale = "en-US"
} = {}) {
    const normalized = normalizeAstronomicalEvent(event);
    if (!normalized) return null;

    return new Intl.DateTimeFormat(locale, {
        timeZone,
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(normalized.utc));
}
