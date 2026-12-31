/*
==========================================
BLINKITA METHOD™
BLINKITA OS™

LIVING INTELLIGENCE™
CONVERSATION CORE

The conversational awareness layer
of a Living World™

Version 1.0

Architecture:

Creator
↓
Question
↓
Living Intelligence
↓
World Context
↓
World Memory
↓
Intelligence
↓
Response
↓
Memory Decision
==========================================
*/

import { getWorldState } from "../state/WorldState";

import { WorldIntelligence } from "./WorldIntelligence";



function getMemory(world) {

    if (!world) {

        return [];

    }

    if (Array.isArray(world.memory)) {

        return world.memory;

    }

    if (Array.isArray(world.memory?.events)) {

        return world.memory.events;

    }

    return [];

}



function getIntelligence(world) {

    return {

        ...(world?.intelligence || {}),

        level:
            world?.intelligence?.level || 0,

        insights:
            world?.intelligence?.insights || [],

        history:
            world?.intelligence?.history || []

    };

}



function buildContext(worldState) {
    const activeWorld =
        worldState?.livingWorld || {};

    const contextualWorld = {
        ...activeWorld,
        ...worldState,

        id:
            activeWorld.id ||
            worldState?.id ||
            null,

        identity:
            activeWorld.identity ||
            worldState?.identity ||
            null,

        status:
            worldState?.status ||
            activeWorld.status ||
            null,

        creationStage:
            activeWorld.creationStage ||
            null,

        lifecycle:
            activeWorld.lifecycle ||
            null,

        seed:
            activeWorld.seed ||
            null,

        creator:
            worldState?.creator ||
            activeWorld.creator ||
            null,

        evolution:
            worldState?.evolution ||
            activeWorld.evolution ||
            null,

        journey:
            worldState?.journey ||
            activeWorld.journey ||
            null,

        relationships:
            worldState?.relationships ||
            activeWorld.relationships ||
            [],

        harmony:
            worldState?.harmony ||
            activeWorld.harmony ||
            null,

        discovery:
            worldState?.discovery ||
            activeWorld.discovery ||
            null,

        creations:
            worldState?.creations ||
            activeWorld.creations ||
            [],

        authenticity:
            worldState?.authenticity ||
            activeWorld.authenticity ||
            null,

        governance:
            worldState?.governance ||
            activeWorld.governance ||
            null,

        decision:
            worldState?.decision ||
            activeWorld.decision ||
            null,

        action:
            worldState?.action ||
            activeWorld.action ||
            null,

        portalAnswers:
            worldState?.portalAnswers ||
            activeWorld.portalAnswers ||
            {},

        portalResponses:
            worldState?.portalResponses ||
            activeWorld.portalResponses ||
            {},

        memory:
            worldState?.memory ||
            activeWorld.memory ||
            [],

        intelligence:
            worldState?.intelligence ||
            activeWorld.intelligence ||
            {}
    };

    const memory =
        getMemory(contextualWorld);

    const intelligence =
        getIntelligence(contextualWorld);

    const guidance =
        WorldIntelligence.analyze(
            contextualWorld
        );

    return {
        world: {
            id: contextualWorld.id,
            identity: contextualWorld.identity,
            status: contextualWorld.status,
            creationStage: contextualWorld.creationStage,
            lifecycle: contextualWorld.lifecycle,
            seed: contextualWorld.seed,
            creator: contextualWorld.creator,
            evolution: contextualWorld.evolution,
            journey: contextualWorld.journey,
            relationships: contextualWorld.relationships,
            harmony: contextualWorld.harmony,
            discovery: contextualWorld.discovery,
            creations: contextualWorld.creations,
            authenticity: contextualWorld.authenticity,
            governance: contextualWorld.governance,
            decision: contextualWorld.decision,
            action: contextualWorld.action,
            portalAnswers: contextualWorld.portalAnswers,
            portalResponses: contextualWorld.portalResponses
        },
        memory,
        intelligence,
        guidance
    };
}



export const LivingIntelligence = {



    getContext() {

        const world =
            getWorldState();

        return buildContext(
            world
        );

    },



    prepareConversation(

        message

    ) {

        const world =
            getWorldState();

        const context =
            buildContext(
                world
            );



        return {

            message,

            context,

            timestamp:
                new Date().toISOString()

        };

    },



    createResponse({

        message,

        response,

        remember = false,

        importance = 1

    }) {

        const world =
            getWorldState();



        return {

            message,

            response,

            remember,

            importance,

            worldId:
                world?.id || null,

            timestamp:
                new Date().toISOString()

        };

    }

};
