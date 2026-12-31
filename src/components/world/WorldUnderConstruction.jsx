import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    WorldRegistry
} from "../../core/registry/WorldRegistry";

import {
    LivingWorldRuntime
} from "../../core/runtime/LivingWorldRuntime";

import {
    getWorldState
} from "../../core/state/WorldState";


const WORLD_NAMES = {
    method: "BLINKITA METHOD™",
    os: "BLINKITA OS™",
    academy: "BLINKITA ACADEMY™",
    ai: "BLINKITA AI™",
    studio: "BLINKITA STUDIO™",
    "living-worlds": "LIVING WORLDS™",
    "living-memory": "LIVING MEMORY™",
    market: "MARKET™",
    timeline: "TIMELINE™",
    library: "LIBRARY™",
    community: "COMMUNITY™",
    ecosystem: "BLINKITA ECOSYSTEM™"
};


function formatDate(value) {
    if (!value) {
        return "Not recorded";
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not recorded"
        : date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}


export default function WorldUnderConstruction() {
    const { worldId } = useParams();
    const navigate = useNavigate();

    const world = WorldRegistry.getWorld(worldId);

    const [activeWorldId, setActiveWorldId] = useState(
        () => getWorldState().livingWorld?.id || null
    );

    const [error, setError] = useState("");

    if (world) {
        const memoryEvents = Array.isArray(world.stateSnapshot?.memory?.events)
            ? world.stateSnapshot.memory.events
            : Array.isArray(world.memory)
                ? world.memory
                : [];

        const progress =
            world.stateSnapshot?.progress ??
            world.record?.progress ??
            0;

        const currentPortal =
            world.stateSnapshot?.currentPortal ||
            world.record?.currentPortal ||
            "Not started";

        const creatorName =
            world.creatorIdentity?.name ||
            "Creator workspace";

        function openWorld() {
            const result = LivingWorldRuntime.activateWorld(worldId);

            if (!result) {
                setError(
                    "This world could not be opened in the current Creator workspace."
                );
                return;
            }

            setActiveWorldId(worldId);
            setError("");
            navigate("/world-dashboard");
        }

        return (
            <main style={{
                minHeight: "100vh",
                padding: "64px 24px",
                boxSizing: "border-box",
                background: "#091119",
                color: "#f4f7f8"
            }}>
                <section style={{ maxWidth: "900px", margin: "0 auto" }}>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        style={{
                            marginBottom: "32px",
                            padding: "9px 14px",
                            border: "1px solid rgba(255,255,255,.2)",
                            borderRadius: "999px",
                            background: "transparent",
                            color: "inherit",
                            cursor: "pointer"
                        }}
                    >
                        ← Back to Living Worlds
                    </button>

                    <p style={{
                        margin: "0 0 14px",
                        fontSize: "11px",
                        fontWeight: 800,
                        letterSpacing: ".2em",
                        opacity: .6
                    }}>
                        LIVING WORLD PROFILE
                    </p>

                    <h1 style={{
                        margin: "0 0 18px",
                        fontSize: "clamp(32px, 6vw, 58px)",
                        lineHeight: 1.05
                    }}>
                        {world.identity?.name || "Untitled Living World"}
                    </h1>

                    <p style={{
                        maxWidth: "720px",
                        margin: "0 0 36px",
                        color: "#aab7c0",
                        fontSize: "16px",
                        lineHeight: 1.7
                    }}>
                        {world.identity?.essence ||
                            world.identity?.purpose ||
                            world.seed?.essence ||
                            "A Living World created within the BLINKITA ecosystem."}
                    </p>

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                        gap: "14px",
                        marginBottom: "34px"
                    }}>
                        {[
                            ["CREATOR", creatorName],
                            ["STATUS", world.stateSnapshot?.status || world.status || "seed"],
                            ["CURRENT PORTAL", currentPortal],
                            ["PROGRESS", `${progress}%`],
                            ["MEMORY RECORDS", String(memoryEvents.length)],
                            ["CREATED", formatDate(world.createdAt || world.identity?.createdAt)]
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                style={{
                                    padding: "18px",
                                    border: "1px solid rgba(255,255,255,.12)",
                                    borderRadius: "16px",
                                    background: "rgba(255,255,255,.035)"
                                }}
                            >
                                <div style={{
                                    marginBottom: "8px",
                                    fontSize: "10px",
                                    letterSpacing: ".14em",
                                    opacity: .55
                                }}>
                                    {label}
                                </div>
                                <strong style={{ fontSize: "14px" }}>
                                    {value}
                                </strong>
                            </div>
                        ))}
                    </div>

                    {world.identity?.purpose && (
                        <section style={{ marginBottom: "24px" }}>
                            <h2 style={{ fontSize: "14px", letterSpacing: ".12em" }}>
                                PURPOSE
                            </h2>
                            <p style={{ color: "#aab7c0", lineHeight: 1.7 }}>
                                {world.identity.purpose}
                            </p>
                        </section>
                    )}

                    {world.identity?.audience && (
                        <section style={{ marginBottom: "24px" }}>
                            <h2 style={{ fontSize: "14px", letterSpacing: ".12em" }}>
                                WHO THIS WORLD SERVES
                            </h2>
                            <p style={{ color: "#aab7c0", lineHeight: 1.7 }}>
                                {world.identity.audience}
                            </p>
                        </section>
                    )}

                    {error && (
                        <p role="alert" style={{ color: "#ffb6a8", marginBottom: "18px" }}>
                            {error}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={openWorld}
                        style={{
                            padding: "15px 24px",
                            border: "1px solid rgba(255,255,255,.35)",
                            borderRadius: "999px",
                            background: "rgba(255,255,255,.1)",
                            color: "inherit",
                            fontSize: "13px",
                            fontWeight: 700,
                            letterSpacing: ".08em",
                            cursor: "pointer"
                        }}
                    >
                        {activeWorldId === worldId
                            ? "CONTINUE THIS LIVING WORLD"
                            : "OPEN THIS LIVING WORLD"}
                    </button>

                </section>
            </main>
        );
    }

    const worldName =
        WORLD_NAMES[worldId] ||
        "THIS LIVING WORLD™";

    return (
        <main
            style={{
                minHeight: "100vh",
                display: "grid",
                placeItems: "center",
                padding: "40px 24px",
                boxSizing: "border-box",
                background: "#091119",
                color: "#f4f7f8",
                textAlign: "center"
            }}
        >
            <section style={{ maxWidth: "720px" }}>
                <p
                    style={{
                        margin: "0 0 18px",
                        fontSize: "11px",
                        fontWeight: 800,
                        letterSpacing: ".18em",
                        opacity: .65
                    }}
                >
                    {worldName}
                </p>

                <h1
                    style={{
                        margin: "0 0 14px",
                        fontSize: "clamp(24px, 5vw, 42px)",
                        lineHeight: 1.15,
                        letterSpacing: ".03em"
                    }}
                >
                    THIS LIVING WORLD IS BEING BUILT.
                </h1>

                <p
                    style={{
                        margin: 0,
                        fontSize: "16px",
                        lineHeight: 1.6,
                        color: "#9eabb5"
                    }}
                >
                    More is coming soon.
                </p>
            </section>
        </main>
    );
}
