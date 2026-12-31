import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
    getWorldState
} from "../../core/state/WorldState";

import {
    getSignImage
} from "../../core/tzolkin/TzolkinImages";

import {
    calculateTzolkin as calculateCoreTzolkin,
    calculateLivingTime as calculateCoreLivingTime
} from "../../core/tzolkin/TzolkinCalculator";

import {
    tzolkinSigns as TZOLKIN_SIGNS
} from "../../core/tzolkin/TzolkinData";

import "./LivingTimeHeader.css";





function calculateTzolkin(year, month, day) {
    const result = calculateCoreTzolkin(
        new Date(Date.UTC(year, month - 1, day))
    );

    return {
        tone: result.tone.number,
        signIndex: result.sign.index,
        sign: TZOLKIN_SIGNS[result.sign.index],
        kin: result.kin
    };
}


function TzolkinSignVisual({
    sign
}) {

    if (!sign) {
        return (
            <span className="tzolkin-sign-visual">
                <span className="tzolkin-sign-fallback">
                    ☼
                </span>
            </span>
        );
    }


    return (

        <span className="tzolkin-sign-visual">

            <img
                src={getSignImage(
                    sign.classic
                )}
                alt={`${sign.classic} Tzolk'in sign`}
                onError={(event) => {

                    event.currentTarget.style.display =
                        "none";

                    const fallback =
                        event.currentTarget.nextElementSibling;

                    if (fallback) {
                        fallback.style.opacity =
                            "1";
                    }

                }}
            />

            <span className="tzolkin-sign-fallback">
                {sign.symbol}
            </span>

        </span>

    );

}


export default function LivingTimeHeader() {

    const navigate = useNavigate();


    const worldState =
        getWorldState() || {};


    const creator =
        worldState.creator || {};


    const identity =
        creator.identity || {};


    const birthMatrix =
        identity.birthMatrix || null;


    const today =
        new Date();


    const todayTzolkin =
        useMemo(

            () =>
                calculateTzolkin(
                    today.getUTCFullYear(),
                    today.getUTCMonth() + 1,
                    today.getUTCDate()
                ),

            [
                today.getUTCFullYear(),
                today.getUTCMonth(),
                today.getUTCDate()
            ]

        );


    const livingTimeToday =
        useMemo(

            () =>
                calculateCoreLivingTime(
                    birthMatrix,
                    todayTzolkin
                ),

            [
                birthMatrix,
                todayTzolkin
            ]

        );


    return (

        <section
            className="
                world-builder-day-energy
            "
        >

            {/* =================================================
                TODAY'S LIVING TIME
            ================================================= */}

            <div
                className="
                    world-builder-time-panel
                "
            >

                <div
                    className="
                        world-builder-day-symbol
                        calculated-tzolkin-symbol
                    "
                >

                    <TzolkinSignVisual
                        sign={
                            todayTzolkin.sign
                        }
                    />

                </div>


                <div>

                    <span>
                        TODAY'S LIVING TIME
                    </span>


                    <small
                        className="
                            world-builder-gregorian-date
                        "
                    >

                        {today.toLocaleDateString(
                            "en-US",
                            {
                                day: "2-digit",
                                month: "long",
                                year: "numeric"
                            }
                        )}

                    </small>


                    <strong>

                        {todayTzolkin.tone}{" "}

                        {
                            todayTzolkin.sign?.classic ||
                            ""
                        }

                    </strong>


                    <small>

                        Kin{" "}

                        {todayTzolkin.kin}

                        {" · "}

                        {
                            todayTzolkin.sign?.element ||
                            ""
                        }

                    </small>

                </div>

            </div>


            <div
                className="
                    world-builder-time-divider
                "
            />


            {/* =================================================
                MY LIVING TIME TODAY
            ================================================= */}

            <div
                className="
                    world-builder-time-panel
                "
            >

                <div
                    className="
                        world-builder-day-symbol
                        calculated-tzolkin-symbol
                    "
                >

                    {livingTimeToday ? (

                        <TzolkinSignVisual
                            sign={
                                livingTimeToday.sign
                            }
                        />

                    ) : (

                        <span className="tzolkin-sign-visual">

                            <span className="tzolkin-sign-fallback">
                                ☼
                            </span>

                        </span>

                    )}

                </div>


                <div>

                    <span>
                        MY LIVING TIME TODAY
                    </span>


                    <strong>

                        {
                            livingTimeToday ? (
                                `${livingTimeToday.tone} ${livingTimeToday.sign.classic}`
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => navigate("/world/creator")}
                                    className="living-time-calculate-link"
                                >
                                    Calculate Your Birth Matrix →
                                </button>
                            )
                        }

                    </strong>


                    {livingTimeToday && (

                        <small>

                            Kin{" "}

                            {livingTimeToday.kin}

                            {" · "}

                            {livingTimeToday.sign.element}

                        </small>

                    )}

                </div>

            </div>


        </section>

    );

}







