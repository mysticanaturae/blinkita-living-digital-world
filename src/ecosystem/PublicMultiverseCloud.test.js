import test from "node:test";
import assert from "node:assert/strict";
import {
    isSafePublicUrl,
    normalizePublicProfile,
    PublicMultiverseCloud
} from "./PublicMultiverseCloud.js";

test("normalizes only the curated public profile fields", () => {
    assert.deepEqual(normalizePublicProfile({
        displayName: "  Maya Creator  ",
        locality: " Hopkins ",
        country: " Belize ",
        bio: "  A short introduction  ",
        isDiscoverable: true,
        email: "private@example.com",
        localCreatorId: "local-secret"
    }), {
        display_name: "Maya Creator",
        locality: "Hopkins",
        country: "Belize",
        bio: "A short introduction",
        is_discoverable: true
    });
});

test("limits public profile field lengths", () => {
    const profile = normalizePublicProfile({
        displayName: "A".repeat(120),
        locality: "B".repeat(120),
        country: "C".repeat(120),
        bio: "D".repeat(300)
    });
    assert.equal(profile.display_name.length, 80);
    assert.equal(profile.locality.length, 100);
    assert.equal(profile.country.length, 100);
    assert.equal(profile.bio.length, 240);
});

test("accepts only empty or HTTPS public URLs within the database limit", () => {
    assert.equal(isSafePublicUrl(""), true);
    assert.equal(isSafePublicUrl("https://blinkita.com/market/item"), true);
    assert.equal(isSafePublicUrl("http://blinkita.com/market/item"), false);
    assert.equal(isSafePublicUrl("javascript:alert(1)"), false);
    assert.equal(isSafePublicUrl("not a URL"), false);
    assert.equal(isSafePublicUrl(`https://example.com/${"a".repeat(500)}`), false);
});

test("reports missing cloud configuration without attempting account access", () => {
    assert.equal(PublicMultiverseCloud.getStatus().configured, false);
});
