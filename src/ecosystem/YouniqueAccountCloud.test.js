import test from "node:test";
import assert from "node:assert/strict";
import {
    normalizeNatalProfile,
    normalizeYouniqueMembership,
    normalizeYouniqueProfile
} from "./YouniqueAccountCloud.js";

const userId = "11111111-1111-4111-8111-111111111111";

test("normalizes only the safe fields from the signed-in Younique profile", () => {
    assert.deepEqual(
        normalizeYouniqueProfile({
            id: userId,
            full_name: "Creator",
            avatar_url: "https://example.com/avatar.png",
            created_at: "2027-01-01T00:00:00Z",
            updated_at: "2027-01-01T00:00:00Z",
            private_extra: "must not be exposed"
        }, userId),
        {
            id: userId,
            fullName: "Creator",
            avatarUrl: "https://example.com/avatar.png",
            createdAt: "2027-01-01T00:00:00Z",
            updatedAt: "2027-01-01T00:00:00Z"
        }
    );
});

test("rejects a profile returned for a different account", () => {
    assert.throws(() => normalizeYouniqueProfile({
        id: "22222222-2222-4222-8222-222222222222",
        full_name: "Other account"
    }, userId), /does not belong/);
});

test("normalizes membership fields without exposing provider identifiers", () => {
    assert.deepEqual(
        normalizeYouniqueMembership({
            user_id: userId,
            plan: "PREMIUM",
            status: "active",
            current_period_end: "2027-02-01T00:00:00Z",
            created_at: "2027-01-01T00:00:00Z",
            updated_at: "2027-01-01T00:00:00Z",
            provider: "private-provider",
            provider_subscription_id: "private-subscription-id"
        }, userId),
        {
            plan: "PREMIUM",
            status: "active",
            currentPeriodEnd: "2027-02-01T00:00:00Z",
            createdAt: "2027-01-01T00:00:00Z",
            updatedAt: "2027-01-01T00:00:00Z"
        }
    );
});

test("rejects membership records for another account", () => {
    assert.throws(() => normalizeYouniqueMembership({
        user_id: "22222222-2222-4222-8222-222222222222",
        plan: "FREE",
        status: "active"
    }, userId), /does not belong/);
});

test("rejects unsupported membership values and invalid account identifiers", () => {
    assert.throws(() => normalizeYouniqueMembership({
        user_id: userId,
        plan: "ROOT",
        status: "active"
    }, userId), /unsupported plan or status/);
    assert.throws(() => normalizeYouniqueProfile({ id: userId }, "not-a-uuid"), /valid signed-in account/);
});

test("normalizes only the display-safe fields from a natal profile", () => {
    assert.deepEqual(normalizeNatalProfile({
        id: "33333333-3333-4333-8333-333333333333",
        profileName: "My profile",
        birthDate: "1978-03-10",
        birthLocalTime: "00:55:00",
        birthPlace: "Ljubljana",
        profileType: "personal",
        archivedAt: null,
        createdAt: "2027-01-01T00:00:00Z",
        updatedAt: "2027-01-01T00:00:00Z",
        latitude: 46.05,
        longitude: 14.5,
        privateExtra: "must not be exposed"
    }), {
        id: "33333333-3333-4333-8333-333333333333",
        profileName: "My profile",
        birthDate: "1978-03-10",
        birthLocalTime: "00:55:00",
        birthPlace: "Ljubljana",
        profileType: "personal",
        archivedAt: null,
        createdAt: "2027-01-01T00:00:00Z",
        updatedAt: "2027-01-01T00:00:00Z"
    });
});

test("rejects natal profiles without a valid identifier", () => {
    assert.throws(() => normalizeNatalProfile({ id: "invalid" }), /invalid profile identifier/);
});
