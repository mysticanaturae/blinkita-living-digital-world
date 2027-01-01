/*
==========================================
BLINKITA METHOD™

MEMORY LISTENER™

Automatic world memory response

Version 1.2
==========================================
*/

import { subscribe } from "../events/EventBus.js";
import { WorldMemory } from "./WorldMemory.js";
import { EventTypes } from "../events/EventTypes.js";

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

function handleArchiveAssetAdded(event) { WorldMemory.rememberArchiveAssetAdded(event.payload); }
function handleArchiveAssetUpdated(event) { WorldMemory.rememberArchiveAssetUpdated(event.payload); }
function handleArchiveAssetRemoved(event) { WorldMemory.rememberArchiveAssetRemoved(event.payload); }
function handleLibraryBookPublished(event) { WorldMemory.rememberLibraryBookPublished(event.payload); }
function handleLibraryBookImported(event) { WorldMemory.rememberLibraryBookImported(event.payload); }
function handleLibraryBookRemoved(event) { WorldMemory.rememberLibraryBookRemoved(event.payload); }
function handleMarketDraftSaved(event) { WorldMemory.rememberMarketDraftSaved(event.payload); }
function handleCircleCreated(event) { WorldMemory.rememberCircleCreated(event.payload); }
function handleCircleUpdated(event) { WorldMemory.rememberCircleUpdated(event.payload); }
function handleCircleMemberJoined(event) { WorldMemory.rememberCircleMemberJoined(event.payload); }
function handleCircleMemberLeft(event) { WorldMemory.rememberCircleMemberLeft(event.payload); }
function handleCircleArchived(event) { WorldMemory.rememberCircleArchived(event.payload); }
function handleCircleListingShared(event) { WorldMemory.rememberCircleListingShared(event.payload); }
function handleAmbassadorJoined(event) { WorldMemory.rememberAmbassadorJoined(event.payload); }
function handleAmbassadorUpdated(event) { WorldMemory.rememberAmbassadorUpdated(event.payload); }
function handleAmbassadorLeft(event) { WorldMemory.rememberAmbassadorLeft(event.payload); }

let initialized = false;

export function initializeMemoryListener() {
    if (initialized) return false;
    subscribe(EventTypes.PORTAL_ENTERED, handlePortalEntered);
    subscribe(EventTypes.PORTAL_COMPLETED, handlePortalCompleted);
    subscribe(EventTypes.WORLD_CREATED, handleWorldCreated);
    subscribe(EventTypes.STUDIO_PROJECT_CREATED, handleStudioProjectCreated);
    subscribe(EventTypes.STUDIO_PROJECT_UPDATED, handleStudioProjectUpdated);
    subscribe(EventTypes.STUDIO_PROJECT_REMOVED, handleStudioProjectRemoved);
    subscribe(EventTypes.ARCHIVE_ASSET_ADDED, handleArchiveAssetAdded);
    subscribe(EventTypes.ARCHIVE_ASSET_UPDATED, handleArchiveAssetUpdated);
    subscribe(EventTypes.ARCHIVE_ASSET_REMOVED, handleArchiveAssetRemoved);
    subscribe(EventTypes.LIBRARY_BOOK_PUBLISHED, handleLibraryBookPublished);
    subscribe(EventTypes.LIBRARY_BOOK_IMPORTED, handleLibraryBookImported);
    subscribe(EventTypes.LIBRARY_BOOK_REMOVED, handleLibraryBookRemoved);
    subscribe(EventTypes.MARKET_DRAFT_SAVED, handleMarketDraftSaved);
    subscribe(EventTypes.CIRCLE_CREATED, handleCircleCreated);
    subscribe(EventTypes.CIRCLE_UPDATED, handleCircleUpdated);
    subscribe(EventTypes.CIRCLE_MEMBER_JOINED, handleCircleMemberJoined);
    subscribe(EventTypes.CIRCLE_MEMBER_LEFT, handleCircleMemberLeft);
    subscribe(EventTypes.CIRCLE_ARCHIVED, handleCircleArchived);
    subscribe(EventTypes.CIRCLE_LISTING_SHARED, handleCircleListingShared);
    subscribe(EventTypes.AMBASSADOR_JOINED, handleAmbassadorJoined);
    subscribe(EventTypes.AMBASSADOR_UPDATED, handleAmbassadorUpdated);
    subscribe(EventTypes.AMBASSADOR_LEFT, handleAmbassadorLeft);
    initialized = true;
    return true;
}
