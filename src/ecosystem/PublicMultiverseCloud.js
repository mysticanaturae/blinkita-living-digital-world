import { supabaseConfig, getSupabaseConfigurationStatus } from "../lib/supabaseConfig.js";
import { getSession } from "../lib/supabaseClient.js";

const PROFILE_TABLE = "blinkita_creator_public_profiles";
const IDENTITY_LINK_TABLE = "blinkita_creator_identity_links";
const CIRCLE_TABLE = "blinkita_public_circles";
const LISTING_TABLE = "blinkita_circle_public_listings";

function cleanText(value, maxLength) {
    return String(value ?? "").trim().slice(0, maxLength);
}

export function normalizePublicProfile(profile = {}) {
    return {
        display_name: cleanText(profile.displayName ?? profile.display_name, 80),
        locality: cleanText(profile.locality, 100),
        country: cleanText(profile.country, 100),
        bio: cleanText(profile.bio, 240),
        is_discoverable: profile.isDiscoverable === true || profile.is_discoverable === true
    };
}

export function isSafePublicUrl(value) {
    if (!value) return true;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && value.length <= 500;
    } catch {
        return false;
    }
}

async function authenticatedContext() {
    const status = getSupabaseConfigurationStatus();
    if (!status.configured) throw new Error(status.message);
    const session = await getSession();
    const userId = session?.user?.id;
    if (!session?.access_token || !userId) throw new Error("Please sign in to your BLINKITA account first.");
    return { session, userId };
}

async function request(table, { method = "GET", query = "", body, session = null, prefer = "return=representation" } = {}) {
    const status = getSupabaseConfigurationStatus();
    if (!status.configured) throw new Error(status.message);
    const response = await fetch(`${supabaseConfig.url}/rest/v1/${table}${query ? `?${query}` : ""}`, {
        method,
        headers: {
            apikey: supabaseConfig.anonKey,
            ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
            "Content-Type": "application/json",
            Prefer: prefer
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(payload?.message || payload?.hint || payload?.details || "The BLINKITA MULTIVERSE request failed.");
    }
    return payload;
}

export const PublicMultiverseCloud = {
    getStatus() {
        return getSupabaseConfigurationStatus();
    },

    async getLocalCreatorLink(localCreatorId) {
        const { session, userId } = await authenticatedContext();
        const localId = cleanText(localCreatorId, 160);
        if (!localId) throw new Error("A local Creator identity is required.");
        const rows = await request(IDENTITY_LINK_TABLE, {
            session,
            query: `select=local_creator_id,linked_at&user_id=eq.${encodeURIComponent(userId)}&local_creator_id=eq.${encodeURIComponent(localId)}&limit=1`
        });
        return rows?.[0] || null;
    },

    async linkLocalCreator(localCreatorId) {
        const { session, userId } = await authenticatedContext();
        const localId = cleanText(localCreatorId, 160);
        if (!localId) throw new Error("A local Creator identity is required.");
        const rows = await request(IDENTITY_LINK_TABLE, {
            method: "POST",
            session,
            query: "on_conflict=user_id,local_creator_id",
            prefer: "resolution=merge-duplicates,return=representation",
            body: { user_id: userId, local_creator_id: localId }
        });
        return rows?.[0] || { local_creator_id: localId, linked: true };
    },

    async getMyPublicProfile() {
        const { session, userId } = await authenticatedContext();
        const rows = await request(PROFILE_TABLE, {
            session,
            query: `select=user_id,display_name,locality,country,bio,is_discoverable,consented_at,updated_at&user_id=eq.${encodeURIComponent(userId)}&limit=1`
        });
        return rows?.[0] || null;
    },

    async saveMyPublicProfile(profile, { consent = false } = {}) {
        const { session, userId } = await authenticatedContext();
        const normalized = normalizePublicProfile(profile);
        if (!normalized.display_name || !normalized.locality || !normalized.country) {
            throw new Error("Add your public name, locality and country before saving the profile.");
        }
        if (normalized.is_discoverable && consent !== true) {
            throw new Error("Explicit consent is required before making this profile discoverable.");
        }
        const existing = await this.getMyPublicProfile();
        const body = {
            ...normalized,
            user_id: userId,
            consented_at: normalized.is_discoverable
                ? (existing?.consented_at || new Date().toISOString())
                : (existing?.consented_at || null)
        };
        const rows = await request(PROFILE_TABLE, {
            method: "POST",
            session,
            query: "on_conflict=user_id",
            prefer: "resolution=merge-duplicates,return=representation",
            body
        });
        return rows?.[0] || body;
    },

    async turnOffPublicProfile() {
        const { session, userId } = await authenticatedContext();
        const rows = await request(PROFILE_TABLE, {
            method: "PATCH",
            session,
            query: `user_id=eq.${encodeURIComponent(userId)}`,
            body: { is_discoverable: false }
        });
        return rows?.[0] || null;
    },

    async listDiscoverableProfiles() {
        const rows = await request(PROFILE_TABLE, {
            query: "select=user_id,display_name,locality,country,bio&is_discoverable=eq.true&order=display_name.asc"
        });
        return Array.isArray(rows) ? rows : [];
    },

    async listDiscoverableCircles(ownerUserId) {
        const ownerId = cleanText(ownerUserId, 80);
        if (!ownerId) throw new Error("A creator account reference is required.");
        const rows = await request(CIRCLE_TABLE, {
            query: `select=id,owner_user_id,name,description,created_at,updated_at&owner_user_id=eq.${encodeURIComponent(ownerId)}&visibility=eq.discoverable&status=eq.active&order=name.asc`
        });
        return Array.isArray(rows) ? rows : [];
    },

    async listPublicCircleListings(circleId) {
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const rows = await request(LISTING_TABLE, {
            query: `select=id,circle_id,listing_id,title,category,public_url,shared_at&circle_id=eq.${encodeURIComponent(id)}&status=eq.published&visibility=eq.public&order=shared_at.desc`
        });
        return Array.isArray(rows) ? rows : [];
    },

    async createMyCircle({ name, description = "", visibility = "private" } = {}) {
        const { session, userId } = await authenticatedContext();
        const cleanName = cleanText(name, 80);
        if (!cleanName) throw new Error("Add a Circle name before saving.");
        if (!["private", "invite-only", "discoverable"].includes(visibility)) throw new Error("Choose a valid Circle visibility.");
        const rows = await request(CIRCLE_TABLE, {
            method: "POST",
            session,
            body: {
                owner_user_id: userId,
                name: cleanName,
                description: cleanText(description, 500),
                visibility,
                status: "active"
            }
        });
        return rows?.[0] || null;
    },

    async archiveMyCircle(circleId) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const rows = await request(CIRCLE_TABLE, {
            method: "PATCH",
            session,
            query: `id=eq.${encodeURIComponent(id)}`,
            body: { status: "archived" }
        });
        return rows?.[0] || null;
    },

    async sharePublicListing(circleId, listing) {
        const { session, userId } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        const listingId = cleanText(listing?.id, 160);
        const title = cleanText(listing?.title, 120);
        const category = cleanText(listing?.category, 60);
        const publicUrl = cleanText(listing?.publicUrl ?? listing?.public_url, 500);
        if (!id || !listingId || !title) throw new Error("A Circle and a published listing are required.");
        if (listing?.status !== "published" || listing?.visibility !== "public") {
            throw new Error("Only listings already published with public visibility can be shared.");
        }
        if (String(listing?.ownerId ?? listing?.creatorId ?? "") !== userId) {
            throw new Error("Only the authenticated listing owner can share this listing.");
        }
        if (!isSafePublicUrl(publicUrl)) throw new Error("Public listing links must use HTTPS.");
        const rows = await request(LISTING_TABLE, {
            method: "POST",
            session,
            query: "on_conflict=circle_id,listing_id",
            prefer: "resolution=merge-duplicates,return=representation",
            body: {
                circle_id: id,
                owner_user_id: userId,
                listing_id: listingId,
                title,
                category,
                public_url: publicUrl,
                status: "published",
                visibility: "public"
            }
        });
        return rows?.[0] || null;
    }
};

export { IDENTITY_LINK_TABLE };
