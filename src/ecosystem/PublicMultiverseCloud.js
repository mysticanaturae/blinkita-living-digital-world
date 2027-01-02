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


export async function hashCircleInvitationToken(token, cryptoApi = globalThis.crypto) {
    const value = cleanText(token, 200);
    if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("This Circle invitation link is invalid.");
    if (!cryptoApi?.subtle) throw new Error("Secure invitation verification is not available in this browser.");
    const bytes = new TextEncoder().encode(value.toLowerCase());
    const digest = await cryptoApi.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function createCircleInvitationToken(cryptoApi = globalThis.crypto) {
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

export function normalizeLivingTimeNoteRows(notes = {}, userId) {
    if (typeof userId !== "string" || !userId.trim()) throw new Error("A signed-in account is required to save Living Time notes.");
    const rows = [];
    for (const noteType of ["day", "moon"]) {
        const values = notes?.[noteType] || [];
        if (!Array.isArray(values)) throw new Error("Invalid " + noteType + " notes collection.");
        for (const note of values) {
            if (typeof note?.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(note.date)) throw new Error("A Living Time note has an invalid date.");
            const [year, month, day] = note.date.split("-").map(Number);
            const date = new Date(Date.UTC(year, month - 1, day));
            if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new Error("A Living Time note has an invalid calendar date.");
            if (typeof note.text !== "string" || !note.text.trim() || note.text.length > 2000) throw new Error("Living Time notes must contain 1 to 2,000 characters.");
            rows.push({ user_id: userId, note_type: noteType, note_date: note.date, note_text: note.text });
        }
    }
    return rows;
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

    async listMyLivingTimeNotes() {
        const { session, userId } = await authenticatedContext();
        const rows = await request("blinkita_creator_living_time_notes", {
            session,
            query: `select=note_type,note_date,note_text,created_at,updated_at&user_id=eq.${encodeURIComponent(userId)}&order=note_date.asc`
        });
        return (Array.isArray(rows) ? rows : []).reduce((notes, row) => {
            const category = row.note_type === "moon" ? "moon" : "day";
            notes[category][row.note_date] = {
                text: row.note_text,
                source: "BLINKITA 13 standalone calendar",
                updatedAt: row.updated_at
            };
            return notes;
        }, { day: {}, moon: {} });
    },

    async addMyLivingTimeNotes(notes = {}) {
        const { session, userId } = await authenticatedContext();
        const rows = normalizeLivingTimeNoteRows(notes, userId);
        if (!rows.length) return { inserted: 0 };
        const inserted = await request("blinkita_creator_living_time_notes", {
            method: "POST",
            session,
            query: "on_conflict=user_id,note_type,note_date",
            prefer: "resolution=ignore-duplicates,return=representation",
            body: rows
        });
        return { inserted: Array.isArray(inserted) ? inserted.length : 0 };
    },
    async saveMyLivingTimeNote(noteType, date, text) {
        const { session, userId } = await authenticatedContext();
        if (!["day", "moon"].includes(noteType)) throw new Error("Choose a valid Living Time note type.");
        if (typeof date !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) throw new Error("A valid note date is required.");
        const [year, month, day] = date.split("-").map(Number);
        const parsedDate = new Date(Date.UTC(year, month - 1, day));
        if (parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
            throw new Error("A valid calendar date is required.");
        }
        if (typeof text !== "string" || !text.trim() || text.length > 2000) {
            throw new Error("Living Time notes must contain 1 to 2,000 characters.");
        }
        const rows = await request("blinkita_creator_living_time_notes", {
            method: "POST",
            session,
            query: "on_conflict=user_id,note_type,note_date",
            prefer: "resolution=merge-duplicates,return=representation",
            body: {
                user_id: userId,
                note_type: noteType,
                note_date: date,
                note_text: text
            }
        });
        return rows?.[0] || null;
    },

    async deleteMyLivingTimeNote(noteType, date) {
        const { session } = await authenticatedContext();
        if (!["day", "moon"].includes(noteType) || !/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
            throw new Error("A valid note type and date are required.");
        }
        return request("blinkita_creator_living_time_notes", {
            method: "DELETE",
            session,
            query: `note_type=eq.${noteType}&note_date=eq.${encodeURIComponent(date)}`,
            prefer: "return=minimal"
        });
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
        const token = createCircleInvitationToken();
        const tokenHash = await hashCircleInvitationToken(token);
        const rows = await request("blinkita_circle_invitations", {
            method: "POST",
            session,
            body: { circle_id: id, invited_by: userId, token_hash: tokenHash }
        });
        if (!rows?.[0]?.id) throw new Error("The invitation could not be created.");
        return { id: rows[0].id, token, expiresAt: rows[0].expires_at };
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
        return request("rpc/blinkita_revoke_circle_invitation", {
            method: "POST",
            session,
            body: { p_invitation_id: id }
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
        const tokenHash = await hashCircleInvitationToken(token);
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
                query: `select=id,name,description,visibility,status,owner_user_id&id=eq.${encodeURIComponent(membership.circle_id)}&status=eq.active&limit=1`
            });
            return rows?.[0] ? { ...rows[0], joined_at: membership.joined_at } : null;
        })).then(rows => rows.filter(Boolean));
    },


    async listCircleMessages(circleId, { limit = 50 } = {}) {
        const { session, userId } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        if (!id) throw new Error("A Circle reference is required.");
        const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
        const rows = await request("blinkita_circle_messages", {
            session,
            query: `select=id,circle_id,author_user_id,body,created_at,updated_at,edited_at&circle_id=eq.${encodeURIComponent(id)}&order=created_at.desc&limit=${safeLimit}`
        });
        return (Array.isArray(rows) ? rows : []).map(row => ({
            ...row,
            is_mine: row.author_user_id === userId
        })).reverse();
    },

    async createCircleMessage(circleId, body) {
        const { session, userId } = await authenticatedContext();
        const id = cleanText(circleId, 80);
        const message = String(body ?? "").trim();
        if (!id) throw new Error("A Circle reference is required.");
        if (!message || message.length > 4000) throw new Error("Write a message of 1 to 4,000 characters.");
        const rows = await request("blinkita_circle_messages", {
            method: "POST",
            session,
            body: { circle_id: id, author_user_id: userId, body: message }
        });
        return rows?.[0] ? { ...rows[0], is_mine: true } : null;
    },

    async updateCircleMessage(messageId, body) {
        const { session, userId } = await authenticatedContext();
        const id = cleanText(messageId, 80);
        const message = String(body ?? "").trim();
        if (!id) throw new Error("A message reference is required.");
        if (!message || message.length > 4000) throw new Error("Write a message of 1 to 4,000 characters.");
        const rows = await request("blinkita_circle_messages", {
            method: "PATCH",
            session,
            query: `id=eq.${encodeURIComponent(id)}&author_user_id=eq.${encodeURIComponent(userId)}`,
            body: { body: message, updated_at: new Date().toISOString(), edited_at: new Date().toISOString() }
        });
        if (!rows?.[0]) throw new Error("This message could not be updated. You can edit only your own messages.");
        return { ...rows[0], is_mine: true };
    },

    async deleteCircleMessage(messageId) {
        const { session } = await authenticatedContext();
        const id = cleanText(messageId, 80);
        if (!id) throw new Error("A message reference is required.");
        return request("blinkita_circle_messages", {
            method: "DELETE",
            session,
            query: `id=eq.${encodeURIComponent(id)}`,
            prefer: "return=minimal"
        });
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
