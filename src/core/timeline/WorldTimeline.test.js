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
