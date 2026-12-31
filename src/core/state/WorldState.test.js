import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();

globalThis.localStorage = globalThis.localStorage || {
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

const { addWorldMemory, getWorldState, updateWorldState } =
    await import("./WorldState.js");

const { WorldRegistry } =
    await import("../registry/WorldRegistry.js");


test("active world and registry stay synchronized after memory writes", () => {
    WorldRegistry.clear();

    const world = {
        id: "living-world-registry-sync-test",
        identity: { name: "BLINKITA Test World" },
        memory: [],
        journey: { stage: "beginning", milestones: [] },
        evolution: { stage: "seed", level: 0, milestones: [] },
        relationships: [],
        record: {
            currentPortal: null,
            visitedPortals: [],
            completedPortals: [],
            progress: 0
        }
    };

    updateWorldState({
        livingWorld: world,
        currentPortal: "arrival",
        visitedPortals: ["arrival"],
        completedPortals: [],
        progress: 0,
        memory: { events: [] },
        journey: { stage: "arrival", milestones: [] },
        evolution: { stage: "awakening", level: 1, milestones: [] }
    });

    const memoryEvent = {
        id: "registry-sync-memory-event",
        type: "TEST_MEMORY",
        message: "Memory must be reflected in the registered world.",
        timestamp: "2026-12-30T00:00:00.000Z"
    };

    addWorldMemory(memoryEvent);

    const activeWorld = getWorldState().livingWorld;
    const registeredWorld = WorldRegistry.getWorld(world.id);

    assert.deepEqual(activeWorld.memory, [memoryEvent]);
    assert.deepEqual(registeredWorld.memory, [memoryEvent]);
    assert.equal(registeredWorld.record.currentPortal, "arrival");
    assert.equal(registeredWorld.journey.stage, "arrival");
    assert.equal(registeredWorld.evolution.stage, "awakening");

    const creator = getWorldState().creator;
    assert.ok(creator.id);

    updateWorldState({
        creator: {
            ...creator,
            identity: {
                ...creator.identity,
                name: "BLANKA"
            }
        }
    });

    const registeredAfterCreatorSave = WorldRegistry.getWorld(world.id);

    assert.equal(registeredAfterCreatorSave.creatorId, creator.id);
    assert.equal(registeredAfterCreatorSave.creatorIdentity.name, "BLANKA");
});
