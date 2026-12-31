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

values.set("blinkita_world_state", "{malformed");
values.set("blinkita_world_registry", "{malformed");

const { WorldStorage } = await import("./WorldStorage.js");
const { WorldRegistry } = await import("../registry/WorldRegistry.js");


test("malformed saved state falls back safely instead of crashing startup", () => {
    assert.equal(WorldStorage.load(), null);
});


test("malformed registry data falls back to an empty registry", () => {
    assert.deepEqual(WorldRegistry.getWorlds(), []);
});


test("world state and registry can be saved and restored", () => {
    const worldState = {
        id: "storage-roundtrip-test",
        creator: { identity: { name: "BLANKA" } }
    };

    const world = {
        id: "registry-roundtrip-test",
        identity: { name: "BLINKITA" }
    };

    WorldStorage.save(worldState);
    WorldRegistry.registerWorld(world);

    assert.deepEqual(WorldStorage.load(), worldState);
    assert.deepEqual(WorldRegistry.getWorld(world.id), world);
});


test("storage gracefully degrades when browser storage is unavailable", () => {
    const availableStorage = globalThis.localStorage;
    globalThis.localStorage = null;

    const value = { id: "memory-only-state" };

    assert.equal(WorldStorage.save(value), value);
    assert.equal(WorldStorage.load(), null);

    globalThis.localStorage = availableStorage;
});
