/*
==========================================
BLINKITA METHOD™
LIVING DIGITAL WORLD™

WORLD STATE™

The living condition
and memory foundation
of a Living World™

Version 3.1
==========================================
*/

import { VisitorProfile }
from "../profile/VisitorProfile.js";


import { WorldLifecycle }
from "../world/WorldLifecycle.js";


import { WorldStorage }
from "../storage/WorldStorage.js";

import {
    WorldRegistry
} from "../registry/WorldRegistry.js";

import {
    createEmptyWorldState,
    createWorldStateSnapshot,
    restoreWorldStateSnapshot
} from "./WorldStateSnapshot.js";





const savedWorld =

    WorldStorage.load();







/*
==========================================
INITIAL WORLD STATE™

The first breath
of a Living World™

==========================================
*/


let worldState =


savedWorld


||


{


    id:

        Date.now(),



    createdAt:

        new Date().toISOString(),





    currentPortal:

        "arrival",



    visitedPortals:

        [

            "arrival"

        ],



    completedPortals:

        [],





    progress:

        0,





    status:

        "seed",





    evolution:

    {

        stage:

            "awakening",


        level:

            1,


        milestones:

            []

    },





    journey:

    {

        stage:

            "arrival",


        milestones:

            []

    },





    /*
    ======================================
    LIVING MEMORY™
    ======================================
    */

    memory: {

        events: []

    },





    /*
    ======================================
    PORTAL ANSWERS™

    Canonical memory of the Creator's
    answers to the Living Portals.

    ======================================
    */

    portalAnswers: {},



    /*
    ======================================
    PORTAL RESPONSES™

    Compatibility layer for existing
    portal response records.

    ======================================
    */

    portalResponses: {},





    relationships:

        [],





    harmony:

    {

        level:

            0,


        connections:

            0,


        collaborations:

            0,


        resonance:

            0,


        history:

            []

    },





    /*
    ======================================
    DISCOVERY LAYER™

    The intelligence of exploration
    inside a Living World™

    ======================================
    */

    discovery:

    {

        level:

            0,


        curiosity:

            0,


        knowledge:

            0,


        possibilities:

            0,


        creations:

            0,


        history:

            []

    },





    creations:

        [],





    creator:

        VisitorProfile.createProfile(),





    /*
    ======================================
    AUTHENTICITY LAYER™

    The identity essence
    of a Living World™

    ======================================
    */

    authenticity:

    {

        level:

            0,


        history:

            []

    },





    /*
    ======================================
    GOVERNANCE LAYER™

    The wisdom balance
    of a Living World™

    ======================================
    */

    governance:

    {

        decisions:

            0,


        evaluations:

            [],


        history:

            []

    },





    /*
    ======================================
    INTELLIGENCE LAYER™

    The awareness state
    of a Living World™

    ======================================
    */

    intelligence:

    {

        level:

            0,


        insights:

            [],


        history:

            []

    },





    /*
    ======================================
    DECISION LAYER™

    The choice intelligence
    of a Living World™

    ======================================
    */

    decision:

    {

        choices:

            [],


        history:

            []

    },





    /*
    ======================================
    ACTION LAYER™

    The execution state
    of a Living World™

    ======================================
    */

    action:

    {

        executed:

            0,


        history:

            []

    },





    lastActive:

        new Date().toISOString()



};





/*
==========================================
STATE MIGRATION™

Protect older saved worlds

==========================================
*/


worldState.evolution ||= {

    stage:

        "awakening",

    level:

        1,

    milestones:

        []

};




worldState.journey ||= {

    stage:

        "arrival",

    milestones:

        []

};




worldState.memory ||= {

    events:

        []

};

if (Array.isArray(worldState.memory)) {
    worldState.memory = {
        events: worldState.memory
    };
} else if (!Array.isArray(worldState.memory.events)) {
    worldState.memory = {
        ...worldState.memory,
        events: []
    };
}





worldState.portalAnswers ||= {};




worldState.portalResponses ||= {};




worldState.relationships ||= [];




worldState.creations ||= [];


worldState.creator ||= VisitorProfile.createProfile();

if (!worldState.creator.id) {
    const newCreatorProfile = VisitorProfile.createProfile();

    worldState.creator = {
        ...newCreatorProfile,
        ...worldState.creator,
        id: newCreatorProfile.id,
        createdAt:
            worldState.creator.createdAt ||
            newCreatorProfile.createdAt,
        updatedAt:
            worldState.creator.updatedAt ||
            newCreatorProfile.updatedAt
    };
}

worldState.creator.identity = {
    name: "",
    archetype: "Explorer",
    description: "",
    ...(worldState.creator.identity || {})
};

worldState.creator.journey = {
    stage: "awakening",
    discoveredPortals: [],
    completedPortals: [],
    ...(worldState.creator.journey || {})
};

worldState.creator.creations = Array.isArray(worldState.creator.creations)
    ? worldState.creator.creations
    : [];

worldState.creator.evolution = {
    level: 1,
    experience: 0,
    stage: "Beginning",
    ...(worldState.creator.evolution || {})
};

worldState.creator.status ||= "beginning";




worldState.harmony ||= {

    level: 0,

    connections: 0,

    collaborations: 0,

    resonance: 0,

    history: []

};




worldState.discovery ||= {

    level: 0,

    curiosity: 0,

    knowledge: 0,

    possibilities: 0,

    creations: 0,

    history: []

};




worldState.intelligence ||= {

    level: 0,

    insights: [],

    history: []

};




worldState.decision ||= {

    choices: [],

    history: []

};




worldState.action ||= {

    executed: 0,

    history: []

};




worldState.authenticity ||= {

    level: 0,

    history: []

};




worldState.governance ||= {

    decisions: 0,

    evaluations: [],

    history: []

};





/*
==========================================
PERSIST ACTIVE WORLD™

Keep the active WorldState and the
WorldRegistry snapshot in sync.
==========================================
*/

function persistWorldState() {
    const activeWorld = worldState.livingWorld;

    if (activeWorld?.id) {
        const memoryEvents = Array.isArray(worldState.memory?.events)
            ? worldState.memory.events
            : Array.isArray(worldState.memory)
                ? worldState.memory
                : activeWorld.memory || [];

        const syncedWorld = {
            ...activeWorld,
            creatorId:
                worldState.creator?.id ||
                activeWorld.creatorId ||
                null,
            creatorIdentity:
                worldState.creator?.identity ||
                activeWorld.creatorIdentity ||
                null,
            memory: [...memoryEvents],
            journey: {
                ...(activeWorld.journey || {}),
                ...(worldState.journey || {})
            },
            evolution: {
                ...(activeWorld.evolution || {}),
                ...(worldState.evolution || {})
            },
            relationships: Array.isArray(worldState.relationships)
                ? [...worldState.relationships]
                : activeWorld.relationships || [],
            record: {
                ...(activeWorld.record || {}),
                currentPortal:
                    worldState.currentPortal ??
                    activeWorld.record?.currentPortal,
                visitedPortals:
                    worldState.visitedPortals ??
                    activeWorld.record?.visitedPortals ??
                    [],
                completedPortals:
                    worldState.completedPortals ??
                    activeWorld.record?.completedPortals ??
                    [],
                progress:
                    worldState.progress ??
                    activeWorld.record?.progress,
                lastActive:
                    worldState.lastActive ??
                    activeWorld.record?.lastActive
            },
            lastActive:
                worldState.lastActive ||
                activeWorld.lastActive ||
                null,
            stateSnapshot:
                createWorldStateSnapshot(worldState)
        };

        worldState = {
            ...worldState,
            livingWorld: syncedWorld
        };

        WorldRegistry.registerWorld(syncedWorld);
    }

    WorldStorage.save(worldState);

    return worldState;
}


/*
==========================================
START NEW LIVING WORLD™

Creates an isolated state for a new world
while preserving the current Creator.
==========================================
*/

export function startNewWorldState(world) {
    if (!world || !world.id) {
        return null;
    }

    const creator = worldState.creator;
    const worldBuilderExperience = worldState.worldBuilderExperience;

    worldState = {
        ...createEmptyWorldState(world),
        creator,
        worldBuilderExperience,
        livingWorld: world
    };

    return persistWorldState();
}


/*
==========================================
ACTIVATE LIVING WORLD™

Restores the selected world's own state
without carrying data from another world.
==========================================
*/

export function activateWorldState(worldId) {
    const world = WorldRegistry.getWorld(worldId);

    if (!world) {
        return null;
    }

    if (
        world.creatorId &&
        worldState.creator?.id &&
        world.creatorId !== worldState.creator.id
    ) {
        return null;
    }

    worldState = restoreWorldStateSnapshot(
        world,
        worldState.creator,
        worldState.worldBuilderExperience
    );

    return persistWorldState();
}


/*
==========================================
GET WORLD STATE™

==========================================
*/


export function getWorldState(){


    return worldState;


}







/*
==========================================
UPDATE WORLD STATE™

==========================================
*/


export function updateWorldState(

    updates

){


    worldState = {


        ...worldState,


        ...updates,


        lastActive:

            new Date().toISOString()


    };




    persistWorldState();




    return worldState;


}







/*
==========================================
ADD WORLD MEMORY™

Creates living history

==========================================
*/


export function addWorldMemory(

    event

){


    worldState = {


        ...worldState,


        memory:{


            ...worldState.memory,


            events:[


                ...worldState.memory.events,


                event


            ]


        },


        lastActive:

            new Date().toISOString()


    };





    persistWorldState();





    return worldState;


}







/*
==========================================
ADD JOURNEY MILESTONE™

==========================================
*/


export function addJourneyMilestone(

    milestone

){


    worldState = {


        ...worldState,


        journey:{


            ...worldState.journey,


            milestones:[


                ...worldState.journey.milestones,


                milestone


            ]


        },


        lastActive:

            new Date().toISOString()


    };





    persistWorldState();





    return worldState;


}







/*
==========================================
COMPLETE WORLD PORTAL™

==========================================
*/


export function completeWorldPortal(

    portalId

){



    const alreadyCompleted =

        worldState.completedPortals.includes(

            portalId

        );





    if(alreadyCompleted){


        return worldState;


    }





    const completedPortals = [


        ...worldState.completedPortals,


        portalId


    ];





    const progress =


        Math.round(


            (

                completedPortals.length / 9

            )

            *

            100


        );





    worldState = {


        ...worldState,


        completedPortals,


        progress,


        lastActive:

            new Date().toISOString()


    };





    persistWorldState();





    return worldState;


}







/*
==========================================
SAVE PORTAL RESPONSE™

Stores the Creator's answer
inside the Living World™

This is the canonical write path
for Creator portal answers.

==========================================
*/


export function savePortalResponse(

    portalId,

    response

){


    const timestamp =

        new Date().toISOString();


    const existingAnswer =

        worldState.portalAnswers?.[portalId];


    const portalAnswer = {

        ...(existingAnswer || {}),

        response,

        timestamp

    };


    worldState = {


        ...worldState,


        portalAnswers: {


            ...worldState.portalAnswers,


            [portalId]:

                portalAnswer


        },


        portalResponses: {


            ...worldState.portalResponses,


            [portalId]: {


                response,

                timestamp


            }


        },


        memory: {


            ...worldState.memory,


            events: [


                ...worldState.memory.events,


                {


                    type:

                        "PORTAL_RESPONSE",


                    portalId,


                    response,


                    timestamp


                }


            ]


        },


        lastActive:

            timestamp


    };




    persistWorldState();




    console.log(

        "🧠 Portal Response Saved:",

        portalId,

        response

    );




    return worldState;


}







/*
==========================================
ENTER WORLD PORTAL™

==========================================
*/


export function enterWorldPortal(

    portalId

){


    const alreadyVisited =


        worldState.visitedPortals.includes(

            portalId

        );





    let nextStatus =

        worldState.status;





    if(

        portalId === "world-seed"

    ){


        nextStatus =

            WorldLifecycle.stages.GROWING.id;


    }





    if(

        portalId === "living-world"

    ){


        nextStatus =

            WorldLifecycle.stages.LIVING.id;


    }





    worldState = {


        ...worldState,


        currentPortal:

            portalId,


        status:

            nextStatus,


        lastActive:

            new Date().toISOString(),




        visitedPortals:


            alreadyVisited


                ?


                worldState.visitedPortals



                :



                [


                    ...worldState.visitedPortals,


                    portalId


                ],





        creator:


            VisitorProfile.discoverPortal(


                worldState.creator,


                portalId


            )


    };





    persistWorldState();





    return worldState;


}
