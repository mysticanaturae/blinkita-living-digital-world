/*
==========================================

BLINKITA METHODâ„˘

RUNTIME INITIALIZERâ„˘

Awakens the Living World Runtimeâ„˘

Version 1.0

==========================================
*/



import { LivingWorldRuntime }

from "./LivingWorldRuntime";

import {
    WorldRegistry
}
from "../registry/WorldRegistry";

import {
    updateWorldState
} from "../state/WorldState.js";





export function initializeRuntime(){

    const existingState =
        LivingWorldRuntime.getState();

    /*
    ======================================
    RUNTIME BOOTSTRAP DECISION™

    A persisted Living World already exists:
    reuse it.

    No persisted Living World exists:
    create it through the canonical
    LivingWorldRuntime.createWorld() path.

    ======================================
    */

    if (
        existingState?.livingWorld
    ) {
        const resumedState = updateWorldState({
            lastActive: new Date().toISOString()
        });

        WorldRegistry.registerWorld(
            resumedState.livingWorld
        );

        console.log(
            "🌱 Living World Runtime Resumed",
            resumedState.livingWorld.id
        );

        return {
            world:
                resumedState.livingWorld,

            state:
                resumedState
        };
    }

    const result =
        LivingWorldRuntime.createWorld({
            name: "BLINKITA",
            essence: "The first Living World of the BLINKITA Living Digital World.",
            purpose: "The native world of the BLINKITA ecosystem.",
            origin: "native-world"
        });

    console.log(
        "🌱 Living World Runtime Initialized",
        result.world.id
    );

    return result;

}


