/*
==========================================
BLINKITA MULTIVERSE™

CIRCLES™

Local-first foundation for small groups,
shared interests and future collaboration.

Cloud membership and cross-account sharing
will be connected through the platform backend.
==========================================
*/

import { createEvent } from "../core/events/EventFactory.js";
import { emit } from "../core/events/EventBus.js";
import { EventTypes } from "../core/events/EventTypes.js";

const STORAGE_KEY = "blinkita_circles_v1";
const VISIBILITIES = new Set(["private", "invite-only", "discoverable"]);

function createId() {
    return globalThis.crypto?.randomUUID?.() ||
        `circle-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readCircles() {
    try {
        const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeCircles(circles) {
    try {
        if (!globalThis.localStorage) return false;
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(circles));
        return true;
    } catch {
        return false;
    }
}

function normalizeMember(member, role = "member") {
    if (!member || !String(member.id || "").trim()) return null;
    return {
        id: String(member.id).trim(),
        name: String(member.name || "Creator").trim(),
        role,
        joinedAt: new Date().toISOString()
    };
}

function emitCircleEvent(type, circle, extra = {}) {
    emit(type, createEvent({
        type,
        source: "Circles",
        payload: {
            circleId: circle.id,
            name: circle.name,
            visibility: circle.visibility,
            memberCount: circle.members.length,
            createdAt: circle.createdAt,
            updatedAt: circle.updatedAt,
            ...extra
        }
    }));
}

export const Circles = {
    list({ includeArchived = false } = {}) {
        const circles = readCircles();
        return includeArchived
            ? circles
            : circles.filter(circle => circle.status !== "archived");
    },

    get(circleId) {
        return readCircles().find(circle => circle.id === circleId) || null;
    },

    create({ name, description = "", visibility = "private", owner } = {}) {
        const cleanName = String(name || "").trim();
        const member = normalizeMember(owner, "owner");

        if (!cleanName) return { ok: false, reason: "name-required" };
        if (!member) return { ok: false, reason: "owner-required" };
        if (!VISIBILITIES.has(visibility)) return { ok: false, reason: "invalid-visibility" };

        const timestamp = new Date().toISOString();
        const circle = {
            id: createId(),
            name: cleanName,
            description: String(description || "").trim(),
            visibility,
            ownerId: member.id,
            members: [member],
            sharedListings: [],
            status: "active",
            createdAt: timestamp,
            updatedAt: timestamp
        };

        const circles = readCircles();
        if (!writeCircles([circle, ...circles])) {
            return { ok: false, reason: "storage-unavailable" };
        }

        emitCircleEvent(EventTypes.CIRCLE_CREATED, circle, {
            ownerId: member.id,
            ownerName: member.name
        });

        return { ok: true, circle };
    },

    update(circleId, ownerId, patch = {}) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };
        const current = circles[index];
        if (current.ownerId !== ownerId) return { ok: false, reason: "owner-permission-required" };

        const visibility = patch.visibility ?? current.visibility;
        if (!VISIBILITIES.has(visibility)) return { ok: false, reason: "invalid-visibility" };

        const updated = {
            ...current,
            name: patch.name === undefined ? current.name : String(patch.name).trim(),
            description: patch.description === undefined ? current.description : String(patch.description).trim(),
            visibility,
            updatedAt: new Date().toISOString()
        };
        if (!updated.name) return { ok: false, reason: "name-required" };

        circles[index] = updated;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };

        emitCircleEvent(EventTypes.CIRCLE_UPDATED, updated);
        return { ok: true, circle: updated };
    },

    join(circleId, memberData) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };

        const circle = circles[index];
        const member = normalizeMember(memberData);
        if (!member) return { ok: false, reason: "member-required" };
        if (circle.members.some(item => item.id === member.id)) {
            return { ok: true, alreadyMember: true, circle };
        }
        if (circle.status !== "active") return { ok: false, reason: "circle-not-active" };
        if (circle.visibility !== "discoverable") {
            return { ok: false, reason: "invitation-required" };
        }

        const updated = {
            ...circle,
            members: [...circle.members, member],
            updatedAt: new Date().toISOString()
        };
        circles[index] = updated;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };

        emitCircleEvent(EventTypes.CIRCLE_MEMBER_JOINED, updated, {
            memberId: member.id,
            memberName: member.name
        });
        return { ok: true, circle: updated };
    },

    leave(circleId, memberId) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };

        const circle = circles[index];
        const member = circle.members.find(item => item.id === memberId);
        if (!member) return { ok: false, reason: "not-a-member" };
        if (member.role === "owner") return { ok: false, reason: "owner-cannot-leave" };

        const updated = {
            ...circle,
            members: circle.members.filter(item => item.id !== memberId),
            updatedAt: new Date().toISOString()
        };
        circles[index] = updated;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };

        emitCircleEvent(EventTypes.CIRCLE_MEMBER_LEFT, updated, {
            memberId: member.id,
            memberName: member.name
        });
        return { ok: true, circle: updated };
    },

    sharePublishedListing(circleId, ownerId, listing) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };
        const circle = circles[index];
        if (circle.ownerId !== ownerId) return { ok: false, reason: "owner-permission-required" };
        if (circle.status !== "active") return { ok: false, reason: "circle-not-active" };
        if (circle.visibility !== "discoverable") return { ok: false, reason: "circle-not-shareable" };
        if (!listing || listing.status !== "published" || listing.visibility !== "public") {
            return { ok: false, reason: "public-published-listing-required" };
        }
        if (String(listing.ownerId || listing.creatorId || "") !== String(ownerId)) {
            return { ok: false, reason: "listing-owner-mismatch" };
        }
        const listingId = String(listing.id || "").trim();
        const title = String(listing.title || "").trim();
        if (!listingId || !title) return { ok: false, reason: "listing-details-required" };
        const shared = {
            listingId,
            title: title.slice(0, 120),
            category: String(listing.category || "").slice(0, 60),
            publicUrl: String(listing.publicUrl || "").slice(0, 500),
            sharedAt: new Date().toISOString()
        };
        const existingShares = Array.isArray(circle.sharedListings) ? circle.sharedListings : [];
        if (existingShares.some(item => item.listingId === listingId)) {
            return { ok: true, alreadyShared: true, circle };
        }
        const updated = { ...circle, sharedListings: [...existingShares, shared], updatedAt: new Date().toISOString() };
        circles[index] = updated;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };
        emitCircleEvent(EventTypes.CIRCLE_LISTING_SHARED, updated, { listingId, listingTitle: shared.title });
        return { ok: true, circle: updated };
    },

    unshareListing(circleId, ownerId, listingId) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };
        const circle = circles[index];
        if (circle.ownerId !== ownerId) return { ok: false, reason: "owner-permission-required" };
        const existingShares = Array.isArray(circle.sharedListings) ? circle.sharedListings : [];
        const updated = { ...circle, sharedListings: existingShares.filter(item => item.listingId !== listingId), updatedAt: new Date().toISOString() };
        if (updated.sharedListings.length === existingShares.length) return { ok: false, reason: "listing-not-shared" };
        circles[index] = updated;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };
        return { ok: true, circle: updated };
    },

    archive(circleId, ownerId) {
        const circles = readCircles();
        const index = circles.findIndex(circle => circle.id === circleId);
        if (index < 0) return { ok: false, reason: "circle-not-found" };

        const circle = circles[index];
        if (circle.ownerId !== ownerId) return { ok: false, reason: "owner-permission-required" };

        const archived = {
            ...circle,
            status: "archived",
            updatedAt: new Date().toISOString()
        };
        circles[index] = archived;
        if (!writeCircles(circles)) return { ok: false, reason: "storage-unavailable" };

        emitCircleEvent(EventTypes.CIRCLE_ARCHIVED, archived);
        return { ok: true, circle: archived };
    }
};
