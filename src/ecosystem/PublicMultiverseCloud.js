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


async function hashInvitationToken(token) {
    const value = cleanText(token, 200);
    if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("This Circle invitation link is invalid.");
    const cryptoApi = globalThis.crypto;
    if (!cryptoApi?.subtle) throw new Error("Secure invitation verification is not available in this browser.");
    const bytes = new TextEncoder().encode(value.toLowerCase());
    const digest = await cryptoApi.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function createSecureInvitationToken() {
    const cryptoApi = globalThis.crypto;
    if (!cryptoApi?.getRandomValues) throw new Error("Secure invitation generation is not available in this browser.");
    const bytes = new Uint8Array(32);
    cryptoApi.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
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
            query: "on_conflict=local_creator_id",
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

    async listMyCircles() {
        const { session, userId } = await authenticatedContext();
        const rows = await request(CIRCLE_TABLE, {
            session,
            query: `select=id,owner_user_id,name,description,visibility,status,created_at,updated_at&owner_user_id=eq.${encodeURIComponent(userId)}&status=eq.active&order=updated_at.desc`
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

    async updateMyCircle(circleId, { name, description = "", visibility = "private" } = {}) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        const cleanName = cleanText(name, 80);
        if (!id) throw new Error("A Circle reference is required.");
        if (!cleanName) throw new Error("Add a Circle name before saving.");
        if (!["private", "invite-only", "discoverable"].includes(visibility)) throw new Error("Choose a valid Circle visibility.");
        const rows = await request(CIRCLE_TABLE, {
            method: "PATCH",
            session,
            query: `id=eq.${encodeURIComponent(id)}`,
            body: {
                name: cleanName,
                description: cleanText(description, 500),
                visibility
            }
        });
        return rows?.[0] || null;
    },


    async createMyCircleInvitation(circleId) {
        const { session, userId } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const token = createSecureInvitationToken();
        const tokenHash = await hashInvitationToken(token);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        const rows = await request("blinkita_circle_invitations", {
            method: "POST",
            session,
            body: { circle_id: id, invited_by: userId, token_hash: tokenHash, expires_at: expiresAt }
        });
        if (!rows?.[0]?.id) throw new Error("The invitation could not be created.");
        return { id: rows[0].id, token, expiresAt: rows[0].expires_at || expiresAt };
    },

    async listMyCircleInvitations(circleId) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const rows = await request("blinkita_circle_invitations", {
            session,
            query: `select=id,created_at,expires_at,accepted_at,revoked_at&circle_id=eq.${encodeURIComponent(id)}&order=created_at.desc`
        });
        return Array.isArray(rows) ? rows : [];
    },

    async revokeMyCircleInvitation(invitationId) {
        const { session } = await authenticatedContext();
        const id = cleanText(invitationId, 80);
        if (!id) throw new Error("An invitation reference is required.");
        return request("blinkita_circle_invitations", {
            method: "PATCH",
            session,
            query: `id=eq.${encodeURIComponent(id)}&accepted_at=is.null&revoked_at=is.null`,
            body: { revoked_at: new Date().toISOString() }
        });
    },

    async listMyCircleMembers(circleId) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const rows = await request("blinkita_circle_memberships", {
            session,
            query: `select=member_user_id,joined_at&circle_id=eq.${encodeURIComponent(id)}&order=joined_at.asc`
        });
        return Array.isArray(rows) ? rows : [];
    },

    async removeMyCircleMember(circleId, memberUserId) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        const memberId = cleanText(memberUserId, 80);
        if (!id || !memberId) throw new Error("A Circle and member reference are required.");
        return request("blinkita_circle_memberships", {
            method: "DELETE",
            session,
            query: `circle_id=eq.${encodeURIComponent(id)}&member_user_id=eq.${encodeURIComponent(memberId)}`,
            prefer: "return=minimal"
        });
    },


    async leaveMyCircle(circleId) {
        const { session } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        return request("blinkita_circle_memberships", {
            method: "DELETE",
            session,
            query: `circle_id=eq.${encodeURIComponent(id)}`,
            prefer: "return=minimal"
        });
    },

    async acceptCircleInvitation(token) {
        const { session } = await authenticatedContext();
        const tokenHash = await hashInvitationToken(token);
        const response = await fetch(`${supabaseConfig.url}/rest/v1/rpc/blinkita_accept_circle_invitation`, {
            method: "POST",
            headers: {
                apikey: supabaseConfig.anonKey,
                Authorization: `Bearer ${session.access_token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ p_token_hash: tokenHash })
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.message || payload?.hint || "This invitation is invalid, expired or no longer available.");
        return Array.isArray(payload) ? payload[0] || null : payload;
    },

    async listMyCircleMemberships() {
        const { session } = await authenticatedContext();
        const memberships = await request("blinkita_circle_memberships", {
            session,
            query: "select=circle_id,joined_at&order=joined_at.desc"
        });
        if (!Array.isArray(memberships) || !memberships.length) return [];
        return Promise.all(memberships.map(async membership => {
            const rows = await request(CIRCLE_TABLE, {
                session,
                query: `select=id,name,description,visibility,status,owner_user_id& id=eq.${encodeURIComponent(membership.circle_id)}&status=eq.active&limit=1`.replace("& id=", "&id=")
            });
            return rows?.[0] ? { ...rows[0], joined_at: membership.joined_at } : null;
        })).then(rows => rows.filter(Boolean));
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


};

export { IDENTITY_LINK_TABLE };
