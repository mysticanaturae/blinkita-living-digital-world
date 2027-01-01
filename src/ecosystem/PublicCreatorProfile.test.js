import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
};

const { Ambassadors } = await import("./Ambassadors.js");
const { Circles } = await import("./Circles.js");
const { PublicCreatorProfile } = await import("./PublicCreatorProfile.js");

test("public creator profile includes only consented Ambassador data and discoverable owned Circles", () => {
    Ambassadors.join({
        creatorId: "creator-public",
        displayName: "Public Creator",
        locality: "Hopkins",
        country: "Belize",
        bio: "I create learning experiences.",
        consent: true
    });
    const visible = Circles.create({
        name: "Open Circle",
        description: "A public shared space.",
        visibility: "discoverable",
        owner: { id: "creator-public", name: "Public Creator" }
    });
    Circles.create({
        name: "Private Circle",
        description: "Keep this private.",
        visibility: "private",
        owner: { id: "creator-public", name: "Public Creator" }
    });
    Circles.create({
        name: "Someone Else's Circle",
        visibility: "discoverable",
        owner: { id: "another-creator", name: "Another Creator" }
    });

    Circles.sharePublishedListing(visible.circle.id, "creator-public", {
        id: "published-1",
        title: "Public Book",
        status: "published",
        visibility: "public",
        ownerId: "creator-public",
        publicUrl: "https://example.com/public-book"
    });

    const profile = PublicCreatorProfile.get("creator-public");
    assert.equal(profile.displayName, "Public Creator");
    assert.equal(profile.locality, "Hopkins");
    assert.equal(profile.circles.length, 1);
    assert.equal(profile.circles[0].name, "Open Circle");
    assert.equal(profile.circles[0].sharedListings[0].title, "Public Book");
    assert.equal("price" in profile.circles[0].sharedListings[0], false);
    assert.equal("members" in profile.circles[0], false);
});

test("private drafts, inactive Ambassadors and unsafe listing URLs never enter public profiles", () => {
    Ambassadors.join({
        creatorId: "creator-filter",
        displayName: "Filtered Creator",
        locality: "Belmopan",
        country: "Belize",
        consent: true
    });
    const circle = Circles.create({
        name: "Discoverable Circle",
        visibility: "discoverable",
        owner: { id: "creator-filter", name: "Filtered Creator" }
    });
    Circles.sharePublishedListing(circle.circle.id, "creator-filter", {
        id: "published-2",
        title: "Secure Listing",
        status: "published",
        visibility: "public",
        ownerId: "creator-filter",
        publicUrl: "javascript:alert(1)"
    });
    const profile = PublicCreatorProfile.get("creator-filter");
    assert.equal(profile.circles[0].sharedListings[0].publicUrl, "");

    Ambassadors.leave("creator-filter");
    assert.equal(PublicCreatorProfile.get("creator-filter"), null);
    assert.equal(PublicCreatorProfile.list().some(item => item.creatorId === "creator-filter"), false);
});
