/*
==========================================
BLINKITA METHOD™
BLINKITA OS™

WORLD TIMELINE™

The chronological memory trail
of the active Living World™

Version 1.1
==========================================
*/

import {
    addWorldMemory,
    getWorldState
} from "../state/WorldState.js";


const TIMELINE_KEY = "blinkita_world_timeline";


function readLegacyTimeline() {
    try {
        if (!globalThis.localStorage) {
            return [];
        }

        const saved = globalThis.localStorage.getItem(TIMELINE_KEY);

        if (!saved) {
            return [];
        }

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed)
            ? parsed
            : [];
    } catch {
        return [];
    }
}


function normalizeTimestamp(value) {
    if (!value) {
        return null;
    }

    if (typeof value === "number") {
        return value < 1000000000000
            ? value * 1000
            : value;
    }

    const parsed = new Date(value).getTime();

    return Number.isFinite(parsed)
        ? parsed
        : null;
}


function humanizeType(value) {
    return String(value || "LIVING MOMENT")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}


function normalizeEvent(event, index) {
    if (!event || typeof event !== "object") {
        return null;
    }

    const timestamp = normalizeTimestamp(
        event.timestamp ||
        event.createdAt ||
        event.date
    );

    const type = humanizeType(event.type);

    const description =
        event.description ||
        event.message ||
        event.content ||
        event.response ||
        event.question ||
        event.data?.description ||
        "A memory record was saved.";

    const title = event.title || type;

    return {
        id: event.id ?? `timeline-${index}`,
        dedupeKey: event.id
            ? `id:${event.id}`
            : [
                type,
                timestamp,
                title,
                description
            ].join("|"),
        timestamp,
        type,
        title,
        description,
        source: event.source || null
    };
}


function getActiveWorldEvents() {
    const state = getWorldState();

    if (Array.isArray(state?.memory?.events)) {
        return state.memory.events;
    }

    if (Array.isArray(state?.memory)) {
        return state.memory;
    }

    return [];
}


export const WorldTimeline = {
    addEvent(event = {}) {
        const timestamp = new Date().toISOString();

        const memoryEvent = {
            id: event.id || `timeline-${Date.now()}`,
            type: event.type || "LIVING_MOMENT",
            title: event.title || humanizeType(event.type),
            description:
                event.description ||
                event.message ||
                event.content ||
                "",
            message:
                event.message ||
                event.description ||
                event.content ||
                "",
            timestamp,
            createdAt: timestamp,
            source: event.source || "world_timeline",
            data: event.data || {}
        };

        addWorldMemory(memoryEvent);

        return this.getTimeline();
    },


    getTimeline() {
        const combined = [
            ...readLegacyTimeline(),
            ...getActiveWorldEvents()
        ];

        const unique = new Map();

        combined.forEach((event, index) => {
            const normalized = normalizeEvent(event, index);

            if (!normalized) {
                return;
            }

            const key = normalized.dedupeKey;

            if (!unique.has(key)) {
                unique.set(key, normalized);
            }
        });

        return [...unique.values()]
            .map(({ dedupeKey, ...event }) => event)
            .sort(
                (a, b) =>
                    (a.timestamp || 0) - (b.timestamp || 0)
            );
    },


    clear() {
        try {
            globalThis.localStorage?.removeItem(TIMELINE_KEY);
        } catch {
            // Legacy timeline cleanup must never block the active world.
        }
    }
};
