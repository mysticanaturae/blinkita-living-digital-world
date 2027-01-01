/*
==========================================
BLINKITA METHOD™

WORLD MEMORY™

The living archive
of a Living World™

Version 3.1
==========================================
*/

import { addWorldMemory } from "../state/WorldState.js";
import { createMemory } from "./MemoryFactory.js";
import { MemoryTypes } from "./MemoryTypes.js";

export const WorldMemory = {
    rememberPortalVisit(portalId) {
        return this.storeMemory({
            type: MemoryTypes.PORTAL_VISIT,
            message: `Creator entered portal: ${portalId}`,
            data: { portalId }
        });
    },

    rememberPortalCompletion(portalId) {
        return this.storeMemory({
            type: MemoryTypes.PORTAL_COMPLETED,
            message: `Portal completed: ${portalId}`,
            data: { portalId }
        });
    },

    rememberWorldCreation(world) {
        return this.storeMemory({
            type: MemoryTypes.CREATION,
            message: "A new Living World™ was created.",
            data: { worldId: world.id, identity: world.identity },
            importance: 5
        });
    },

    rememberStudioProjectCreated(project) {
        return this.storeMemory({
            type: MemoryTypes.STUDIO_PROJECT_CREATED,
            message: `A Studio project was created: ${project.title}.`,
            data: project,
            importance: 3
        });
    },

    rememberStudioProjectUpdated(project) {
        return this.storeMemory({
            type: MemoryTypes.STUDIO_PROJECT_UPDATED,
            message: `A Studio project was updated: ${project.title}.`,
            data: project,
            importance: 2
        });
    },

    rememberStudioProjectRemoved(project) {
        return this.storeMemory({
            type: MemoryTypes.STUDIO_PROJECT_REMOVED,
            message: `A Studio project was removed: ${project.title}.`,
            data: project,
            importance: 2
        });
    },

    rememberEvolution(data) {
        return this.storeMemory({
            type: MemoryTypes.WORLD_EVOLUTION,
            message: "The Living World™ evolved.",
            data
        });
    },

    rememberHarmony(data) {
        return this.storeMemory({
            type: MemoryTypes.WORLD_HARMONY,
            message: "Harmony expanded inside the Living World™.",
            data
        });
    },

    rememberDiscovery(data) {
        return this.storeMemory({
            type: MemoryTypes.WORLD_DISCOVERY,
            message: "A new discovery awakened.",
            data
        });
    },

    rememberAction(data) {
        return this.storeMemory({
            type: MemoryTypes.WORLD_ACTION,
            message: "A Living World™ action was executed.",
            data
        });
    },

    rememberJourney(data) {
        return this.storeMemory({
            type: MemoryTypes.WORLD_JOURNEY,
            message: "Creator journey advanced.",
            data
        });
    },

    storeMemory({ type, message, data = {}, importance = 1 }) {
        const memory = createMemory({ type, message, data, importance });
        addWorldMemory(memory);
        return memory;
    }
};
