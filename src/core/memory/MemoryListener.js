/*
==========================================
BLINKITA METHOD™

MEMORY LISTENER™

Automatic world memory response

Version 1.2
==========================================
*/

import { subscribe } from "../events/EventBus";
import { WorldMemory } from "./WorldMemory";
import { EventTypes } from "../events/EventTypes";

function handlePortalEntered(event) {
    WorldMemory.rememberPortalVisit(event.payload.portalId);
}

function handlePortalCompleted(event) {
    WorldMemory.rememberPortalCompletion(event.payload.portalId);
}

function handleWorldCreated(event) {
    WorldMemory.rememberWorldCreation(event.payload.world);
}

function handleStudioProjectCreated(event) {
    WorldMemory.rememberStudioProjectCreated(event.payload);
}

function handleStudioProjectUpdated(event) {
    WorldMemory.rememberStudioProjectUpdated(event.payload);
}

function handleStudioProjectRemoved(event) {
    WorldMemory.rememberStudioProjectRemoved(event.payload);
}

export function initializeMemoryListener() {
    subscribe(EventTypes.PORTAL_ENTERED, handlePortalEntered);
    subscribe(EventTypes.PORTAL_COMPLETED, handlePortalCompleted);
    subscribe(EventTypes.WORLD_CREATED, handleWorldCreated);
    subscribe(EventTypes.STUDIO_PROJECT_CREATED, handleStudioProjectCreated);
    subscribe(EventTypes.STUDIO_PROJECT_UPDATED, handleStudioProjectUpdated);
    subscribe(EventTypes.STUDIO_PROJECT_REMOVED, handleStudioProjectRemoved);
}
