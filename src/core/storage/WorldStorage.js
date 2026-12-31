/*
==========================================

BLINKITA METHOD™

WORLD STORAGE™

The resilient local persistence layer
of a Living World™

Version 1.2

==========================================
*/

const STORAGE_KEY = "blinkita_world_state";

let lastSavedState = null;

function getStorage() {
    try {
        return globalThis.localStorage || null;
    } catch (error) {
        console.warn("World storage is unavailable:", error);
        return null;
    }
}

export const WorldStorage = {
    save(worldState) {
        const storage = getStorage();

        if (!storage || !worldState) {
            return worldState;
        }

        try {
            const currentState = JSON.stringify(worldState);

            if (currentState === lastSavedState) {
                return worldState;
            }

            storage.setItem(STORAGE_KEY, currentState);
            lastSavedState = currentState;
        } catch (error) {
            console.warn("World state could not be saved:", error);
        }

        return worldState;
    },

    load() {
        const storage = getStorage();

        if (!storage) {
            return null;
        }

        try {
            const savedWorld = storage.getItem(STORAGE_KEY);

            if (!savedWorld) {
                return null;
            }

            const parsedWorld = JSON.parse(savedWorld);

            if (
                !parsedWorld ||
                typeof parsedWorld !== "object" ||
                Array.isArray(parsedWorld)
            ) {
                throw new Error("Saved world state must be an object.");
            }

            lastSavedState = savedWorld;

            return parsedWorld;
        } catch (error) {
            lastSavedState = null;
            console.warn("Saved world state could not be loaded:", error);
            return null;
        }
    },

    clear() {
        try {
            getStorage()?.removeItem(STORAGE_KEY);
        } catch (error) {
            console.warn("Saved world state could not be cleared:", error);
        }

        lastSavedState = null;
    }
};
