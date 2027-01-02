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

async function readOwnRow(table, columns, ownerColumn, userId, session) {
    const query = new URLSearchParams({
        select: columns,
        [ownerColumn]: `eq.${userId}`,
        limit: "1"
    });
    const response = await fetch(`${supabaseConfig.url}/rest/v1/${table}?${query.toString()}`, {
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
    if (payload.length > 1) throw new Error("The Younique account service returned more than one account record.");
    return payload[0] || null;
}

/**
 * Read-only bridge to the existing Younique account and membership records.
 * It deliberately exposes no profile, membership, invitation or permission writes.
 */
export const YouniqueAccountCloud = {
    getStatus() {
        return getSupabaseConfigurationStatus();
    },

    async getMyProfile() {
        const { session, userId } = await authenticatedContext();
        const row = await readOwnRow(
            PROFILE_TABLE,
            "id,full_name,avatar_url,created_at,updated_at",
            "id",
            userId,
            session
        );
        return normalizeYouniqueProfile(row, userId);
    },

    async getMyMembership() {
        const { session, userId } = await authenticatedContext();
        const row = await readOwnRow(
            MEMBERSHIP_TABLE,
            "user_id,plan,status,current_period_end,created_at,updated_at",
            "user_id",
            userId,
            session
        );
        return normalizeYouniqueMembership(row, userId);
    },

    async getMyAccountSnapshot() {
        const { session, userId } = await authenticatedContext();
        const [profileRow, membershipRow] = await Promise.all([
            readOwnRow(PROFILE_TABLE, "id,full_name,avatar_url,created_at,updated_at", "id", userId, session),
            readOwnRow(MEMBERSHIP_TABLE, "user_id,plan,status,current_period_end,created_at,updated_at", "user_id", userId, session)
        ]);
        return {
            userId,
            profile: normalizeYouniqueProfile(profileRow, userId),
            membership: normalizeYouniqueMembership(membershipRow, userId)
        };
    }
};
