/*
==========================================
BLINKITA MULTIVERSE™

AMBASSADORS™

Opt-in community presence and map lights.

Only a member's chosen public name and
coarse location are exposed. No browser
geolocation or precise coordinates are used.
==========================================
*/

import { createEvent } from "../core/events/EventFactory.js";
import { emit } from "../core/events/EventBus.js";
import { EventTypes } from "../core/events/EventTypes.js";

const STORAGE_KEY = "blinkita_ambassadors_v1";

function createId() {
    return globalThis.crypto?.randomUUID?.() ||
        `ambassador-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readRecords() {
    try {
        const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeRecords(records) {
    try {
        if (!globalThis.localStorage) return false;
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        return true;
    } catch {
        return false;
    }
}

function clean(value, max = 100) {
    return String(value || "").trim().slice(0, max);
}

function emitAmbassadorEvent(type, record) {
    emit(type, createEvent({
        type,
        source: "Ambassadors",
        payload: {
            ambassadorId: record.id,
            creatorId: record.creatorId,
            displayName: record.displayName,
            locality: record.locality,
            country: record.country,
            status: record.status,
            updatedAt: record.updatedAt
        }
    }));
}

export const Ambassadors = {
    list({ includeInactive = false } = {}) {
        const records = readRecords();
        return includeInactive
            ? records
            : records.filter(record => record.status === "active" && record.discoverable === true);
    },

    getByCreator(creatorId) {
        return readRecords().find(record => record.creatorId === creatorId) || null;
    },

    getPublicLights() {
        const grouped = new Map();
        this.list().forEach(record => {
            const key = `${record.locality.toLocaleLowerCase()}|${record.country.toLocaleLowerCase()}`;
            const current = grouped.get(key) || {
                id: key,
                locality: record.locality,
                country: record.country,
                count: 0,
                ambassadors: []
            };
            current.count += 1;
            current.ambassadors.push({
                id: record.id,
                displayName: record.displayName,
                creatorId: record.creatorId
            });
            grouped.set(key, current);
        });
        return [...grouped.values()].sort((a, b) =>
            a.country.localeCompare(b.country) || a.locality.localeCompare(b.locality)
        );
    },

    join({ creatorId, displayName, locality, country, bio = "", consent = false } = {}) {
        const cleanCreatorId = clean(creatorId, 160);
        const cleanName = clean(displayName, 80);
        const cleanLocality = clean(locality, 100);
        const cleanCountry = clean(country, 100);

        if (!cleanCreatorId) return { ok: false, reason: "creator-required" };
        if (!cleanName || !cleanLocality || !cleanCountry) return { ok: false, reason: "profile-fields-required" };
        if (consent !== true) return { ok: false, reason: "consent-required" };

        const records = readRecords();
        const existing = records.find(record => record.creatorId === cleanCreatorId);
        const timestamp = new Date().toISOString();
        const record = {
            id: existing?.id || createId(),
            creatorId: cleanCreatorId,
            displayName: cleanName,
            locality: cleanLocality,
            country: cleanCountry,
            bio: clean(bio, 240),
            discoverable: true,
            consentedAt: existing?.consentedAt || timestamp,
            status: "active",
            createdAt: existing?.createdAt || timestamp,
            updatedAt: timestamp
        };
        const next = existing
            ? records.map(item => item.creatorId === cleanCreatorId ? record : item)
            : [record, ...records];

        if (!writeRecords(next)) return { ok: false, reason: "storage-unavailable" };
        emitAmbassadorEvent(existing ? EventTypes.AMBASSADOR_UPDATED : EventTypes.AMBASSADOR_JOINED, record);
        return { ok: true, ambassador: record };
    },

    leave(creatorId) {
        const records = readRecords();
        const record = records.find(item => item.creatorId === creatorId && item.status === "active");
        if (!record) return { ok: false, reason: "ambassador-not-found" };

        const updated = {
            ...record,
            status: "inactive",
            discoverable: false,
            updatedAt: new Date().toISOString()
        };
        if (!writeRecords(records.map(item => item.id === record.id ? updated : item))) {
            return { ok: false, reason: "storage-unavailable" };
        }
        emitAmbassadorEvent(EventTypes.AMBASSADOR_LEFT, updated);
        return { ok: true, ambassador: updated };
    }
};
