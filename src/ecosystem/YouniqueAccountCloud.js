import { supabaseConfig, getSupabaseConfigurationStatus } from "../lib/supabaseConfig.js";
import { getSession } from "../lib/supabaseClient.js";

const PROFILE_TABLE = "younique_profiles";
const MEMBERSHIP_TABLE = "younique_memberships";

const MEMBERSHIP_PLANS = new Set(["FREE", "BASIC", "ADVANCED", "PREMIUM", "VIP"]);
const MEMBERSHIP_STATUSES = new Set(["inactive", "pending", "active", "past_due", "cancelled"]);

function requireUuid(value, label = "account") {
    const normalized = String(value ?? "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(normalized)) {
        throw new Error(`A valid signed-in ${label} is required.`);
    }
    return normalized;
}

export function normalizeYouniqueProfile(row, expectedUserId) {
    if (!row || typeof row !== "object") return null;
    const userId = requireUuid(expectedUserId);
    if (row.id !== userId) throw new Error("The returned profile does not belong to the signed-in account.");
    return {
        id: userId,
        fullName: typeof row.full_name === "string" ? row.full_name : "",
        avatarUrl: typeof row.avatar_url === "string" ? row.avatar_url : null,
        createdAt: row.created_at || null,
        updatedAt: row.updated_at || null
    };
}

export function normalizeYouniqueMembership(row, expectedUserId) {
    if (!row || typeof row !== "object") return null;
    const userId = requireUuid(expectedUserId);
    if (row.user_id !== userId) throw new Error("The returned membership does not belong to the signed-in account.");
    if (!MEMBERSHIP_PLANS.has(row.plan) || !MEMBERSHIP_STATUSES.has(row.status)) {
        throw new Error("The account membership contains an unsupported plan or status.");
    }
    return {
        plan: row.plan,
        status: row.status,
        currentPeriodEnd: row.current_period_end || null,
        createdAt: row.created_at || null,
        updatedAt: row.updated_at || null
    };
}

async function authenticatedContext() {
    const status = getSupabaseConfigurationStatus();
    if (!status.configured) throw new Error(status.message);
    const session = await getSession();
    const userId = session?.user?.id;
    if (!session?.access_token || !userId) {
        throw new Error("Please sign in to your BLINKITA account first.");
    }
    return { session, userId: requireUuid(userId) };
}

async function readOwnRows(table, columns, ownerColumn, userId, session, order = null) {
    const params = new URLSearchParams({
        select: columns,
        [ownerColumn]: `eq.${userId}`
    });
    if (order) params.set("order", order);
    const response = await fetch(`${supabaseConfig.url}/rest/v1/${table}?${params.toString()}`, {
        method: "GET",
        headers: {
            apikey: supabaseConfig.anonKey,
            Authorization: `Bearer ${session.access_token}`,
            Accept: "application/json"
        }
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(payload?.message || payload?.hint || "The Younique account request failed.");
    }
    if (!Array.isArray(payload)) throw new Error("The Younique account service returned an invalid response.");
    return payload;
}

/**
 * Read-only bridge to the existing Younique account and membership records.
 * Memberships are returned as a collection because the existing schema does
 * not enforce one membership row per user. No write operations are exposed.
 */
export const YouniqueAccountCloud = {
    getStatus() {
        return getSupabaseConfigurationStatus();
    },

    async getMyProfile() {
        const { session, userId } = await authenticatedContext();
        const rows = await readOwnRows(
            PROFILE_TABLE,
            "id,full_name,avatar_url,created_at,updated_at",
            "id",
            userId,
            session
        );
        if (rows.length > 1) throw new Error("The Younique account service returned more than one profile record.");
        return normalizeYouniqueProfile(rows[0] || null, userId);
    },

    async listMyMemberships() {
        const { session, userId } = await authenticatedContext();
        const rows = await readOwnRows(
            MEMBERSHIP_TABLE,
            "user_id,plan,status,current_period_end,created_at,updated_at",
            "user_id",
            userId,
            session,
            "created_at.desc"
        );
        return rows.map(row => normalizeYouniqueMembership(row, userId));
    },

    async getMyAccountSnapshot() {
        const { session, userId } = await authenticatedContext();
        const [profileRows, membershipRows] = await Promise.all([
            readOwnRows(PROFILE_TABLE, "id,full_name,avatar_url,created_at,updated_at", "id", userId, session),
            readOwnRows(MEMBERSHIP_TABLE, "user_id,plan,status,current_period_end,created_at,updated_at", "user_id", userId, session, "created_at.desc")
        ]);
        if (profileRows.length > 1) throw new Error("The Younique account service returned more than one profile record.");
        return {
            userId,
            profile: normalizeYouniqueProfile(profileRows[0] || null, userId),
            memberships: membershipRows.map(row => normalizeYouniqueMembership(row, userId))
        };
    }
};
