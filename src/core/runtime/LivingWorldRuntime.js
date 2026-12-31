/*
==========================================

BLINKITA METHODâ„˘

LIVING WORLD RUNTIMEâ„˘

The heartbeat
of a Living Worldâ„˘

Version 1.1

==========================================
*/


import {
    enterWorldPortal,
    completeWorldPortal,
    getWorldState,
    startNewWorldState,
    activateWorldState,
    savePortalResponse as savePortalResponseFromState
}
from "../state/WorldState";


import {

    createLivingWorld

}

from "../../world/LivingWorld";



import {

    createEvent

}

from "../events/EventFactory";



import {

    emit

}

from "../events/EventBus";



import {

    EventTypes

}

from "../events/EventTypes";







export const LivingWorldRuntime = {




    /*
    ==========================================
    CREATE LIVING WORLDâ„˘

    Creates a new Living World
    and connects it with WorldState.

    ==========================================
    */


    createWorld(

        seed = {}

    ){


        const world =

            createLivingWorld(

                seed

            );





        const state = startNewWorldState(world);


        const event =

            createEvent({

                type:

                    EventTypes.WORLD_CREATED,

                source:

                    "LivingWorldRuntime",

                payload: {

                    worldId:

                        world.id,

                    world,

                    identity:

                        world.identity,

                    createdAt:

                        world.createdAt

                }

            });


        emit(

            event.type,

            event

        );





        console.log(

            "đźŚ± Living World created:",

            world

        );





        return {

            world,

            state

        };


    },





    /*
    ==========================================
    ACTIVATE LIVING WORLD
    ==========================================
    */

    activateWorld(worldId) {
        const state = activateWorldState(worldId);

        if (!state) {
            return null;
        }

        return {
            world: state.livingWorld,
            state
        };
    },


    /*
    ==========================================
    ENTER PORTAL
    ==========================================
    */


    enterPortal(

        portalId

    ){



        const state =

            enterWorldPortal(

                portalId

            );





        const event =

            createEvent({



                type:

                    EventTypes.PORTAL_ENTERED,



                source:

                    "LivingWorldRuntime",



                payload: {


                    portalId,


                    worldId:

                        state.id



                }



            });





        emit(

            event.type,

            event

        );







        return state;


    },







    /*
    ==========================================
    COMPLETE PORTAL
    ==========================================
    */


    completePortal(

        portalId

    ){



        const state =

            completeWorldPortal(

                portalId

            );





        const event =

            createEvent({



                type:

                    EventTypes.PORTAL_COMPLETED,



                source:

                    "LivingWorldRuntime",



                payload: {


                    portalId,


                    worldId:

                        state.id



                }



            });





        emit(

            event.type,

            event

        );







        return state;


    },



/*
==========================================
SAVE PORTAL RESPONSEâ„˘

The Runtime bridge between
Creator input and Living World Memoryâ„˘

==========================================
*/

savePortalResponse(

    portalId,

    response

){

    return savePortalResponseFromState(

        portalId,

        response

    );

},



    /*
    ==========================================
    GET WORLD STATE
    ==========================================
    */


    getState(){



        return getWorldState();



    }




};






