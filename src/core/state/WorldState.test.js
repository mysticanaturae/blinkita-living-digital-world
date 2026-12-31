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

const {
    addWorldMemory,
    activateWorldState,
    getWorldState,
    startNewWorldState,
    updateWorldState
} = await import("./WorldState.js");

const { WorldRegistry } =
    await import("../registry/WorldRegistry.js");



test("each Living World keeps an isolated snapshot and restores it when activated", () => {
    const creatorId = getWorldState().creator.id;

    const worldA = {
        id: "world-snapshot-a",
        identity: { name: "World A" },
        memory: [],
        journey: { stage: "beginning", milestones: [] },
        evolution: { stage: "seed", level: 0, history: [], milestones: [] },
        relationships: [],
        record: { currentPortal: "world-seed", visitedPortals: [], completedPortals: [], progress: 0 }
    };

    startNewWorldState(worldA);

    updateWorldState({
        currentPortal: "vision",
        portalAnswers: { arrival: "A's arrival answer" },
        memory: {
            events: [{ id: "memory-a", message: "Memory belonging to World A." }]
        },
        discovery: {
            level: 2,
            curiosity: 3,
            knowledge: 4,
            possibilities: 5,
            creations: 1,
            history: []
        }
    });

    const worldB = {
        id: "world-snapshot-b",
        identity: { name: "World B" },
        memory: [],
        journey: { stage: "beginning", milestones: [] },
        evolution: { stage: "seed", level: 0, history: [], milestones: [] },
        relationships: [],
        record: { currentPortal: "world-seed", visitedPortals: [], completedPortals: [], progress: 0 }
    };

    startNewWorldState(worldB);

    assert.deepEqual(getWorldState().memory.events, []);
    assert.deepEqual(getWorldState().portalAnswers, {});
    assert.equal(getWorldState().creator.id, creatorId);

    updateWorldState({
        currentPortal: "essence",
        portalAnswers: { arrival: "B's arrival answer" },
        memory: {
            events: [{ id: "memory-b", message: "Memory belonging to World B." }]
        }
    });

    const worldAState = activateWorldState(worldA.id);

    assert.equal(worldAState.livingWorld.identity.name, "World A");
    assert.equal(worldAState.portalAnswers.arrival, "A's arrival answer");
    assert.equal(worldAState.memory.events[0].id, "memory-a");
    assert.equal(worldAState.discovery.level, 2);
    assert.equal(worldAState.creator.id, creatorId);

    const worldBState = activateWorldState(worldB.id);

    assert.equal(worldBState.livingWorld.identity.name, "World B");
    assert.equal(worldBState.portalAnswers.arrival, "B's arrival answer");
    assert.equal(worldBState.memory.events[0].id, "memory-b");
    assert.equal(worldBState.discovery.level, 0);
    assert.equal(worldBState.creator.id, creatorId);
});

test("a Creator cannot activate a Living World owned by another Creator", () => {
    const activeWorldId = getWorldState().livingWorld?.id;

    WorldRegistry.registerWorld({
        id: "world-owned-by-another-creator",
        creatorId: "another-creator-id",
        identity: { name: "Private World" },
        stateSnapshot: {}
    });

    assert.equal(
        activateWorldState("world-owned-by-another-creator"),
        null
    );

    assert.equal(
        getWorldState().livingWorld?.id,
        activeWorldId
    );
});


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
