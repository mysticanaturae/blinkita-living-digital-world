import { normalizeAstronomicalEvent } from "./AstronomicalEvents.js";

export const PLANETARY_BODY_ORDER = [
    "sun", "moon", "mercury", "venus", "mars",
    "jupiter", "saturn", "uranus", "neptune", "pluto"
];

function parseInstant(value) {
    const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
    return Number.isFinite(timestamp) ? timestamp : null;
}

function toUtcString(timestamp) {
    return new Date(timestamp).toISOString().replace(".000Z", "Z");
}

export function buildConstellationTimeline(dataset, body) {
    const startUtc = dataset?.period?.startUtc;
    const endExclusiveUtc = dataset?.period?.endExclusiveUtc;
    const start = parseInstant(startUtc);
    const end = parseInstant(endExclusiveUtc);
    const rawEvents = Array.isArray(dataset?.events) ? dataset.events : [];
    const events = rawEvents
        .map(normalizeAstronomicalEvent)
        .filter(Boolean)
        .filter(event => event.body === body)
        .sort((left, right) => Date.parse(left.utc) - Date.parse(right.utc));
    const initial = dataset?.initialPositions?.[body]?.constellation || events[0]?.from || null;
    const errors = [];

    if (start === null || end === null || end <= start) {
        return { valid: false, errors: ["A valid UTC coverage interval is required."], events, segments: [] };
    }
    if (!initial) {
        return { valid: false, errors: [`No initial constellation is available for ${body}.`], events, segments: [] };
    }

    let current = initial;
    let cursor = start;
    const segments = [];

    for (const event of events) {
        const at = Date.parse(event.utc);
        if (at < start || at >= end) {
            errors.push(`Event ${event.id} falls outside the dataset coverage interval.`);
            continue;
        }
        if (event.from !== current) {
            errors.push(`Transition ${event.id} starts in ${event.from}, expected ${current}.`);
        }
        if (at <= cursor) {
            errors.push(`Transition ${event.id} is not later than the previous timeline boundary.`);
            current = event.to;
            continue;
        }

        segments.push({
            constellation: current,
            startUtc: toUtcString(cursor),
            endExclusiveUtc: event.utc,
            durationMs: at - cursor
        });
        current = event.to;
        cursor = at;
    }

    if (cursor < end) {
        segments.push({
            constellation: current,
            startUtc: toUtcString(cursor),
            endExclusiveUtc: toUtcString(end),
            durationMs: end - cursor
        });
    }

    return {
        valid: errors.length === 0,
        errors,
        body,
        initial,
        final: current,
        events,
        segments,
        startUtc,
        endExclusiveUtc
    };
}

export function getConstellationForInstant(dataset, body, instant = new Date()) {
    const timestamp = parseInstant(instant);
    const timeline = buildConstellationTimeline(dataset, body);
    if (
        timestamp === null
        || !timeline.valid
        || timestamp < Date.parse(timeline.startUtc)
        || timestamp >= Date.parse(timeline.endExclusiveUtc)
    ) return null;

    const segment = timeline.segments.find(item =>
        timestamp >= Date.parse(item.startUtc)
        && timestamp < Date.parse(item.endExclusiveUtc)
    );
    if (!segment) return null;

    const lastTransition = [...timeline.events]
        .reverse()
        .find(event => Date.parse(event.utc) <= timestamp);
    const initialPosition = dataset.initialPositions?.[body];

    return {
        body,
        constellation: segment.constellation,
        asOfUtc: lastTransition?.utc || initialPosition?.dateTime || timeline.startUtc,
        source: lastTransition
            ? "JPL Horizons constellation boundary crossing"
            : initialPosition?.source || "Initial JPL Horizons position"
    };
}

export function getPlanetaryConstellationSnapshot(dataset, instant = new Date()) {
    return PLANETARY_BODY_ORDER.map(body => getConstellationForInstant(dataset, body, instant))
        .filter(Boolean);
}
