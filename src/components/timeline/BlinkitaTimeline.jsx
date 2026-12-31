import { useEffect, useState } from "react";

import {
    WorldTimeline
} from "../../core/timeline/WorldTimeline";

import {
    getWorldState
} from "../../core/state/WorldState";

import {
    calculateTzolkin,
    calculateLivingTime
} from "../../core/tzolkin/TzolkinCalculator";

import "./BlinkitaTimeline.css";
import ExpandableSection from "../shared/ExpandableSection";


function formatDate(value) {
    if (!value) {
        return "Date not recorded";
    }

    const date =
        typeof value === "number" && value < 1000000000000
            ? new Date(value * 1000)
            : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date not recorded";
    }

    return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function formatMemoryType(value) {
    return String(value || "LIVING MOMENT")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}


export default function BlinkitaTimeline() {
    const [activeTab, setActiveTab] = useState("mine");
    const [events, setEvents] = useState([]);

    const worldState = getWorldState();
    const activeWorld = worldState.livingWorld || null;
    const birthMatrix =
        worldState.creator?.identity?.birthMatrix || null;

    const todayTzolkin =
        calculateTzolkin(new Date());

    const livingTimeToday = birthMatrix
        ? calculateLivingTime(birthMatrix, todayTzolkin)
        : null;

    const worldName =
        activeWorld?.identity?.name ||
        "Living World";

    useEffect(() => {
        setEvents(WorldTimeline.getTimeline());
    }, []);

    function refreshTimeline() {
        setEvents(WorldTimeline.getTimeline());
    }

    return (
        <main className="blinkita-timeline">

            <section className="timeline-header">

                <div className="timeline-kicker">
                    BLINKITA LIVING TIME™
                </div>

                <h1>
                    THE LIVING TIMELINE
                </h1>

                <ExpandableSection
                    className="timeline-intro-disclosure"
                    eyebrow="YOUR LIVING TIME"
                    title="A record of what is changing"
                    description={`A chronological memory of what has happened and how ${worldName} continues to evolve.`}
                >
                    <button
                        type="button"
                        className="timeline-refresh"
                        onClick={refreshTimeline}
                    >
                        ↻ REFRESH TIMELINE
                    </button>
                </ExpandableSection>

            </section>


            <div className="timeline-tabs">

                <button
                    type="button"
                    className={
                        activeTab === "mine"
                            ? "timeline-tab active"
                            : "timeline-tab"
                    }
                    onClick={() => setActiveTab("mine")}
                >
                    MY TIMELINE
                </button>

                <button
                    type="button"
                    className={
                        activeTab === "public"
                            ? "timeline-tab active"
                            : "timeline-tab"
                    }
                    onClick={() => setActiveTab("public")}
                >
                    PUBLIC TIMELINE
                </button>

            </div>


            {activeTab === "mine" ? (

                <div className="timeline-content">

                    <ExpandableSection
                        className="timeline-tzolkin-disclosure"
                        eyebrow="LIVING TIME · TZOLK’IN"
                        title="Your time signatures"
                        description="Connect your birth matrix with today's Tzolk'in and personal Living Time."
                    >
                    <section className="tzolkin-section">

                        <div className="section-kicker">
                            LIVING TIME · TZOLK’IN
                        </div>

                        <div className="tzolkin-grid">

                            <article className="tzolkin-card">

                                <div className="tzolkin-label">
                                    CREATOR BIRTH MATRIX
                                </div>

                                {birthMatrix ? (
                                    <>
                                        <h2>
                                            {birthMatrix.tone} {birthMatrix.sign}
                                        </h2>

                                        <p>
                                            Kin {birthMatrix.kin || "—"}
                                            {birthMatrix.date
                                                ? ` · ${birthMatrix.date}`
                                                : ""}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <h2>Birth matrix not saved</h2>
                                        <p>
                                            Add your birth matrix in Creator Space
                                            to connect your personal time signature.
                                        </p>
                                    </>
                                )}

                            </article>


                            <article className="tzolkin-card">

                                <div className="tzolkin-label">
                                    TODAY’S TZOLK’IN
                                </div>

                                <h2>
                                    {todayTzolkin.signature}
                                </h2>

                                <p>
                                    Kin {todayTzolkin.kin}
                                    {" · "}
                                    {todayTzolkin.sign.element}
                                    {" · "}
                                    {todayTzolkin.date}
                                </p>

                            </article>


                            <article className="tzolkin-card combined">

                                <div className="tzolkin-label">
                                    BIRTH × TODAY
                                </div>

                                {livingTimeToday ? (
                                    <>
                                        <h2>
                                            {livingTimeToday.tone}
                                            {" "}
                                            {livingTimeToday.sign.classic}
                                        </h2>

                                        <p>
                                            Living Time Kin {livingTimeToday.kin}
                                            {" · "}
                                            {livingTimeToday.sign.local}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <h2>Awaiting birth matrix</h2>
                                        <p>
                                            Your personal Living Time resonance
                                            appears here when your birth data is saved.
                                        </p>
                                    </>
                                )}

                            </article>

                        </div>

                    </section>
                    </ExpandableSection>


                    <ExpandableSection
                        className="timeline-journey-disclosure"
                        eyebrow={`${worldName.toUpperCase()} · CHRONOLOGICAL RECORD`}
                        title="Your journey through time"
                        description="Real events and moments recorded by your Living World."
                    >
                    <section className="journey-section">

                        <div className="section-kicker">
                            {worldName.toUpperCase()} · CHRONOLOGICAL RECORD
                        </div>

                        {events.length === 0 ? (

                            <div className="timeline-empty">

                                <div className="timeline-empty-symbol">
                                    ◌
                                </div>

                                <h2>
                                    YOUR TIMELINE IS READY
                                </h2>

                                <p>
                                    As you enter portals, create, discover,
                                    make decisions and evolve your Living World,
                                    real events will appear here. Nothing is
                                    added just to fill the timeline.
                                </p>

                            </div>

                        ) : (

                            <div className="timeline-feed">

                                {[...events].reverse().map(event => (

                                    <article
                                        key={event.id}
                                        className="timeline-event"
                                    >

                                        <div className="timeline-event-line" />

                                        <div className="timeline-event-body">

                                            <div className="timeline-event-type">
                                                {formatMemoryType(event.type)}
                                            </div>

                                            <h3>
                                                {event.title}
                                            </h3>

                                            <p>
                                                {event.description}
                                            </p>

                                            <time>
                                                {formatDate(event.timestamp)}
                                            </time>

                                        </div>

                                    </article>

                                ))}

                            </div>

                        )}

                    </section>
                    </ExpandableSection>

                </div>

            ) : (

                <ExpandableSection
                    className="timeline-public-disclosure"
                    eyebrow="PUBLIC TIMELINE"
                    title="Shared timelines"
                    description="Public timelines require explicit sharing permissions and connected accounts."
                >
                <section className="public-timeline">

                    <div className="public-empty">

                        <div className="public-empty-symbol">
                            ◇
                        </div>

                        <h2>
                            THE PUBLIC TIMELINE IS NOT CONNECTED YET
                        </h2>

                        <p>
                            Shared timelines require Creator accounts,
                            cloud storage and explicit sharing permissions.
                            Your private Living World records remain in
                            your own workspace.
                        </p>

                    </div>

                </section>
                </ExpandableSection>

            )}


            <ExpandableSection
                className="timeline-principle-disclosure"
                eyebrow="THE LIVING TIME PRINCIPLE"
                title="Time is what a Living World remembers and becomes."
                description="It is not only what passes."
            >
            <section className="timeline-principle">

                <div className="timeline-principle-label">
                    THE LIVING TIME PRINCIPLE
                </div>

                <p>
                    Time is not only what passes. It is what a Living World
                    remembers, integrates and becomes.
                </p>

            </section>
            </ExpandableSection>

        </main>
    );
}
