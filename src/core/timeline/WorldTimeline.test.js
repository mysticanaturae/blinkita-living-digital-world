import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();

globalThis.localStorage = {
    getItem(key) {
        return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
        values.set(key, String(value));
    },
    removeItem(key) {
        values.delete(key);
    },
    clear() {
        values.clear();
    }
};

const {
    addWorldMemory,
    getWorldState
} = await import("../state/WorldState.js");

const {
    WorldTimeline
} = await import("./WorldTimeline.js");


test("Timeline reads the active Living World's canonical memory events", () => {
    addWorldMemory({
        id: "timeline-memory-1",
        type: "portal_visit",
        message: "The Creator entered the Vision portal.",
        createdAt: "2026-12-20T10:00:00.000Z",
        timestamp: "2026-12-20T10:00:00.000Z"
    });

    const timeline = WorldTimeline.getTimeline();

    const event = timeline.find(
        item => item.id === "timeline-memory-1"
    );

    assert.ok(event);
    assert.equal(event.title, "Portal Visit");
    assert.equal(
        event.description,
        "The Creator entered the Vision portal."
    );
});


test("WorldTimeline.addEvent writes to canonical Living Memory", () => {
    const before = getWorldState().memory.events.length;

    const timeline = WorldTimeline.addEvent({
        type: "creator_decision",
        title: "A new direction",
        description: "The Creator chose a new direction."
    });

    const after = getWorldState().memory.events;

    assert.equal(after.length, before + 1);
    assert.ok(
        after.some(event => event.source === "world_timeline")
    );
    assert.ok(
        timeline.some(event =>
            event.description === "The Creator chose a new direction."
        )
    );
});


test("legacy timeline records are merged and malformed legacy data is ignored", () => {
    values.set(
        "blinkita_world_timeline",
        JSON.stringify([
            {
                id: "legacy-event",
                type: "legacy_event",
                title: "Older timeline event",
                description: "Migrated from the old timeline store.",
                timestamp: "2026-12-01T10:00:00.000Z"
            }
        ])
    );

    let timeline = WorldTimeline.getTimeline();

    assert.ok(
        timeline.some(event => event.id === "legacy-event")
    );

    values.set("blinkita_world_timeline", "{malformed");

    assert.doesNotThrow(() => {
        timeline = WorldTimeline.getTimeline();
    });

    assert.ok(Array.isArray(timeline));
});

test("World Timeline includes private Market draft activity from canonical Living Memory", () => {
    addWorldMemory({
        id: "timeline-market-draft",
        type: "market_draft_saved",
        message: "A private Market book listing draft was saved for: example.pdf.",
        createdAt: "2027-01-01T12:00:00.000Z",
        source: "living_world",
        data: {
            sourceAssetId: "asset-1",
            sourceFileName: "example.pdf",
            draftKind: "book_listing",
            status: "draft"
        }
    });

    const event = WorldTimeline.getTimeline().find(
        item => item.id === "timeline-market-draft"
    );

    assert.ok(event);
    assert.equal(event.type, "Market Draft Saved");
    assert.match(event.description, /private Market book listing draft/);
});
