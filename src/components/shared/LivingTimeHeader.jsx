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
    tzolkinSigns as TZOLKIN_SIGNS,
    tzolkinTones as TZOLKIN_TONES
} from "../../core/tzolkin/TzolkinData";

import "./LivingTimeHeader.css";





function calculateTzolkin(year, month, day) {
    const result = calculateCoreTzolkin(
        new Date(Date.UTC(year, month - 1, day))
    );

    return {
        tone: result.tone.number,
        toneMeaning: result.tone.meaning,
        tonePurpose: result.tone.purpose,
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
        <section className="world-builder-day-energy living-time-compact-window">
            <details className="living-time-detail">
                <summary className="living-time-summary">
                    <span className="living-time-summary-symbol">
                        <TzolkinSignVisual sign={todayTzolkin.sign} />
                    </span>
                    <span className="living-time-summary-copy">
                        <span className="living-time-summary-label">TODAY'S LIVING TIME</span>
                        <strong>{todayTzolkin.tone} {todayTzolkin.sign?.classic || ""}</strong>
                        <small className="living-time-summary-keywords">
                            {todayTzolkin.toneMeaning} · {todayTzolkin.sign?.element || todayTzolkin.sign?.meaning || ""}
                        </small>
                    </span>
                    <span className="living-time-summary-toggle" aria-hidden="true">+</span>
                </summary>
                <div className="living-time-detail-content">
                    <small className="world-builder-gregorian-date">
                        {today.toLocaleDateString("en-US", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric"
                        })}
                    </small>
                    <small>{todayTzolkin.tonePurpose}</small>
                    <small>Kin {todayTzolkin.kin} · {todayTzolkin.sign?.element || ""}</small>
                </div>
            </details>

            <div className="living-time-window-divider" aria-hidden="true" />

            <details className="living-time-detail">
                <summary className="living-time-summary">
                    <span className="living-time-summary-symbol">
                        {livingTimeToday ? (
                            <TzolkinSignVisual sign={livingTimeToday.sign} />
                        ) : (
                            <span className="tzolkin-sign-visual">
                                <span className="tzolkin-sign-fallback">☼</span>
                            </span>
                        )}
                    </span>
                    <span className="living-time-summary-copy">
                        <span className="living-time-summary-label">MY LIVING TIME TODAY</span>
                        <strong>
                            {livingTimeToday ? (
                                `${livingTimeToday.tone} ${livingTimeToday.sign.classic}`
                            ) : (
                                <span className="living-time-summary-cta">Birth Matrix not calculated</span>
                            )}
                        </strong>
                        {livingTimeToday && (
                            <small className="living-time-summary-keywords">
                                {TZOLKIN_TONES.find(tone => tone.number === livingTimeToday.tone)?.meaning} · {livingTimeToday.sign.element || livingTimeToday.sign.meaning}
                            </small>
                        )}
                    </span>
                    <span className="living-time-summary-toggle" aria-hidden="true">+</span>
                </summary>
                <div className="living-time-detail-content">
                    {livingTimeToday ? (
                        <>
                            <small>{TZOLKIN_TONES.find(tone => tone.number === livingTimeToday.tone)?.purpose}</small>
                            <small>Kin {livingTimeToday.kin} · {livingTimeToday.sign.element}</small>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate("/world/creator")}
                            className="living-time-calculate-link"
                        >
                            Calculate Your Birth Matrix →
                        </button>
                    )}
                </div>
            </details>
        </section>
    );
}







