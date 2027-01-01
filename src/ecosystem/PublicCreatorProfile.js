/*
==========================================
BLINKITA MULTIVERSE™
PUBLIC CREATOR PROFILE™

A privacy-filtered view assembled only from
consented Ambassador presence and explicitly
discoverable Circle records.
==========================================
*/

import { Ambassadors } from "./Ambassadors.js";
import { Circles } from "./Circles.js";

function safePublicUrl(value) {
    try {
        const url = new URL(String(value || ""));
        return url.protocol === "https:" ? url.toString() : "";
    } catch {
        return "";
    }
}

function publicCircle(circle) {
    const sharedListings = (Array.isArray(circle.sharedListings) ? circle.sharedListings : [])
        .filter(item => item && item.listingId && item.title)
        .map(item => ({
            listingId: String(item.listingId),
            title: String(item.title).slice(0, 120),
            category: String(item.category || "").slice(0, 60),
            publicUrl: safePublicUrl(item.publicUrl),
            sharedAt: item.sharedAt || null
        }));

    return {
        id: circle.id,
        name: String(circle.name || ""),
        description: String(circle.description || ""),
        memberCount: Array.isArray(circle.members) ? circle.members.length : 0,
        sharedListings
    };
}

export const PublicCreatorProfile = {
    get(creatorId) {
        if (!creatorId) return null;
        const ambassador = Ambassadors.list().find(item => item.creatorId === creatorId);
        if (!ambassador) return null;

        const circles = Circles.list()
            .filter(circle =>
                circle.ownerId === creatorId &&
                circle.status === "active" &&
                circle.visibility === "discoverable"
            )
            .map(publicCircle);

        return {
            creatorId: ambassador.creatorId,
            displayName: ambassador.displayName,
            locality: ambassador.locality,
            country: ambassador.country,
            bio: ambassador.bio || "",
            circles
        };
    },

    list() {
        return Ambassadors.list()
            .map(item => this.get(item.creatorId))
            .filter(Boolean);
    }
};
