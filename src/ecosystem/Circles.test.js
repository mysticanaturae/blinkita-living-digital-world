import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
};

const { Circles } = await import("./Circles.js");

test("a Circle can be created with an owner and saved locally", () => {
    const result = Circles.create({
        name: "Maya Creators",
        description: "A shared space for creators.",
        visibility: "discoverable",
        owner: { id: "creator-1", name: "Creator One" }
    });

    assert.equal(result.ok, true);
    assert.equal(result.circle.members.length, 1);
    assert.equal(result.circle.members[0].role, "owner");
    assert.equal(Circles.get(result.circle.id).name, "Maya Creators");
});

test("discoverable Circles support joining and leaving without duplicate members", () => {
    const created = Circles.create({
        name: "Shared Ideas",
        visibility: "discoverable",
        owner: { id: "owner-1", name: "Owner" }
    });
    const joined = Circles.join(created.circle.id, { id: "member-1", name: "Member" });
    assert.equal(joined.ok, true);
    assert.equal(joined.circle.members.length, 2);

    const duplicate = Circles.join(created.circle.id, { id: "member-1", name: "Member" });
    assert.equal(duplicate.alreadyMember, true);
    assert.equal(duplicate.circle.members.length, 2);

    const left = Circles.leave(created.circle.id, "member-1");
    assert.equal(left.ok, true);
    assert.equal(left.circle.members.length, 1);
});

test("private and invite-only Circles require an invitation before joining", () => {
    const created = Circles.create({
        name: "Private Circle",
        visibility: "private",
        owner: { id: "owner-2", name: "Owner" }
    });
    const result = Circles.join(created.circle.id, { id: "member-2", name: "Member" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "invitation-required");
});

test("only the owner can update or archive a Circle, and owners cannot leave it", () => {
    const created = Circles.create({
        name: "Owner Space",
        visibility: "discoverable",
        owner: { id: "owner-3", name: "Owner" }
    });
    assert.equal(Circles.update(created.circle.id, "someone-else", { name: "Changed" }).reason, "owner-permission-required");
    assert.equal(Circles.leave(created.circle.id, "owner-3").reason, "owner-cannot-leave");
    assert.equal(Circles.archive(created.circle.id, "owner-3").ok, true);
    assert.equal(Circles.list().some(circle => circle.id === created.circle.id), false);
    assert.equal(Circles.list({ includeArchived: true }).some(circle => circle.id === created.circle.id), true);
});

test("only public published Market listings can be shared with a Circle", () => {
    const created = Circles.create({
        name: "Public Creators",
        visibility: "discoverable",
        owner: { id: "owner-share", name: "Owner" }
    });
    const draft = Circles.sharePublishedListing(created.circle.id, "owner-share", {
        id: "listing-draft", title: "Draft", status: "draft", visibility: "private"
    });
    assert.equal(draft.reason, "public-published-listing-required");
    assert.equal(Circles.sharePublishedListing(created.circle.id, "owner-share", {
        id: "other-owner-listing", title: "Not yours", status: "published",
        visibility: "public", ownerId: "someone-else"
    }).reason, "listing-owner-mismatch");

    const shared = Circles.sharePublishedListing(created.circle.id, "owner-share", {
        id: "listing-public", title: "Published Book", status: "published",
        visibility: "public", ownerId: "owner-share", category: "Book", publicUrl: "https://example.com/book"
    });
    assert.equal(shared.ok, true);
    assert.equal(shared.circle.sharedListings.length, 1);
    assert.equal(shared.circle.sharedListings[0].title, "Published Book");
    assert.equal(Circles.sharePublishedListing(created.circle.id, "owner-share", {
        id: "listing-public", title: "Published Book", status: "published", visibility: "public", ownerId: "owner-share"
    }).alreadyShared, true);
    assert.equal(Circles.unshareListing(created.circle.id, "owner-share", "listing-public").ok, true);
});
