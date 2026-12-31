/*
==========================================
BLINKITA METHOD™
BLINKITA OS™

WORLD REGISTRY™

The resilient local index
of Living Worlds™

Version 1.1
==========================================
*/

const STORAGE_KEY = "blinkita_world_registry";

let worldRegistry = [];

function getStorage() {
    try {
        return globalThis.localStorage || null;
    } catch (error) {
        console.warn("World registry storage is unavailable:", error);
        return null;
    }
}

function loadRegistry() {
    const storage = getStorage();

    if (!storage) {
        worldRegistry = [];
        return worldRegistry;
    }

    try {
        const savedRegistry = storage.getItem(STORAGE_KEY);

        if (!savedRegistry) {
            worldRegistry = [];
            return worldRegistry;
        }

        const parsedRegistry = JSON.parse(savedRegistry);

        worldRegistry = Array.isArray(parsedRegistry)
            ? parsedRegistry
            : [];

        return worldRegistry;
    } catch (error) {
        console.warn("World Registry could not be loaded:", error);
        worldRegistry = [];
        return worldRegistry;
    }
}

function saveRegistry() {
    const storage = getStorage();

    if (!storage) {
        return;
    }

    try {
        storage.setItem(STORAGE_KEY, JSON.stringify(worldRegistry));
    } catch (error) {
        console.warn("World Registry could not be saved:", error);
    }
}

loadRegistry();

export const WorldRegistry = {
    registerWorld(world) {
        if (!world || !world.id) {
            return null;
        }

        const existingIndex = worldRegistry.findIndex(
            existingWorld => existingWorld.id === world.id
        );

        if (existingIndex !== -1) {
            worldRegistry[existingIndex] = world;
        } else {
            worldRegistry.push(world);
        }

        saveRegistry();

        return world;
    },

    getWorlds() {
        return [...worldRegistry];
    },

    getWorld(id) {
        return worldRegistry.find(
            world => world.id === id
        ) || null;
    },

    hasWorld(id) {
        return worldRegistry.some(
            world => world.id === id
        );
    },

    removeWorld(id) {
        worldRegistry = worldRegistry.filter(
            world => world.id !== id
        );

        saveRegistry();

        return worldRegistry;
    },

    clear() {
        worldRegistry = [];

        try {
            getStorage()?.removeItem(STORAGE_KEY);
        } catch (error) {
            console.warn("World Registry could not be cleared:", error);
        }
    },

    reload() {
        return loadRegistry();
    }
};
