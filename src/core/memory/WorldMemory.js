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

    rememberArchiveAssetAdded(asset) {
        return this.storeMemory({ type: MemoryTypes.ARCHIVE_ASSET_ADDED, message: `A file was added to Creative Archive: ${asset.name}.`, data: asset, importance: 2 });
    },

    rememberArchiveAssetUpdated(asset) {
        return this.storeMemory({ type: MemoryTypes.ARCHIVE_ASSET_UPDATED, message: `Creative Archive metadata was updated: ${asset.name}.`, data: asset, importance: 1 });
    },

    rememberArchiveAssetRemoved(asset) {
        return this.storeMemory({ type: MemoryTypes.ARCHIVE_ASSET_REMOVED, message: `A file was removed from Creative Archive: ${asset.name}.`, data: asset, importance: 2 });
    },

    rememberLibraryBookPublished(book) {
        return this.storeMemory({ type: MemoryTypes.LIBRARY_BOOK_PUBLISHED, message: `A book was published to Library: ${book.title}.`, data: book, importance: 4 });
    },

    rememberLibraryBookImported(book) {
        return this.storeMemory({ type: MemoryTypes.LIBRARY_BOOK_IMPORTED, message: `A book was restored to Library: ${book.title}.`, data: book, importance: 3 });
    },

    rememberLibraryBookRemoved(book) {
        return this.storeMemory({ type: MemoryTypes.LIBRARY_BOOK_REMOVED, message: `A book was removed from Library: ${book.title}.`, data: book, importance: 2 });
    },

    rememberCircleCreated(circle) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_CREATED, message: `A Circle was created: ${circle.name}.`, data: circle, importance: 3 });
    },

    rememberCircleUpdated(circle) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_UPDATED, message: `A Circle was updated: ${circle.name}.`, data: circle, importance: 2 });
    },

    rememberCircleMemberJoined(circle) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_MEMBER_JOINED, message: `${circle.memberName} joined the Circle: ${circle.name}.`, data: circle, importance: 2 });
    },

    rememberCircleMemberLeft(circle) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_MEMBER_LEFT, message: `${circle.memberName} left the Circle: ${circle.name}.`, data: circle, importance: 1 });
    },

    rememberCircleArchived(circle) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_ARCHIVED, message: `The Circle was archived: ${circle.name}.`, data: circle, importance: 2 });
    },

    rememberMarketDraftSaved(draft) {
        return this.storeMemory({
            type: MemoryTypes.MARKET_DRAFT_SAVED,
            message: `A private Market ${draft.draftKind === "book_listing" ? "book listing" : "offer"} draft was saved for: ${draft.sourceFileName}.`,
            data: draft,
            importance: 2
        });
    },

    rememberCircleListingShared(data) {
        return this.storeMemory({ type: MemoryTypes.CIRCLE_LISTING_SHARED, message: `A public Market listing was shared with Circle: ${data.name}.`, data, importance: 3 });
    },

    rememberAmbassadorJoined(data) {
        return this.storeMemory({ type: MemoryTypes.AMBASSADOR_JOINED, message: `${data.displayName} joined the BLINKITA Ambassador network from ${data.locality}, ${data.country}.`, data, importance: 3 });
    },

    rememberAmbassadorUpdated(data) {
        return this.storeMemory({ type: MemoryTypes.AMBASSADOR_UPDATED, message: `${data.displayName} updated their Ambassador presence.`, data, importance: 1 });
    },

    rememberAmbassadorLeft(data) {
        return this.storeMemory({ type: MemoryTypes.AMBASSADOR_LEFT, message: `${data.displayName} withdrew from the Ambassador network.`, data, importance: 2 });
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
