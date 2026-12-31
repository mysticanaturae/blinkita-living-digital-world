import React, { useMemo, useState } from "react";

import {
    getWorldState
} from "../../core/state/WorldState";

import {
    buildLivingMemoryLayers
} from "../../core/memory/LivingMemoryViewModel";

import "./BlinkitaLivingMemory.css";


function formatMemoryDate(value) {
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
    return String(value || "")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}


export default function BlinkitaLivingMemory() {
    const [snapshot, setSnapshot] = useState(
        () => getWorldState() || {}
    );

    const [activeLayerId, setActiveLayerId] = useState("world");

    const layers = useMemo(
        () => buildLivingMemoryLayers(snapshot),
        [snapshot]
    );

    const activeLayer =
        layers.find(layer => layer.id === activeLayerId) ||
        layers[0];

    const creatorName =
        snapshot.creator?.identity?.name ||
        "Creator workspace";

    const worldName =
        snapshot.livingWorld?.identity?.name ||
        snapshot.livingWorld?.name ||
        "No active Living World";

    const memoryEvents = Array.isArray(snapshot.memory?.events)
        ? snapshot.memory.events
        : Array.isArray(snapshot.memory)
            ? snapshot.memory
            : [];

    function refreshMemory() {
        setSnapshot({
            ...(getWorldState() || {})
        });
    }

    return (
        <main className="blinkita-living-memory">

            <section className="living-memory-header">

                <div className="living-memory-kicker">
                    BLINKITA LIVING MEMORY™
                </div>

                <h1>A WORLD THAT REMEMBERS</h1>

                <p>
                    Living Memory gathers what your world has experienced,
                    what its Creator has recorded and how the world has changed.
                    These are the records your system has actually saved.
                </p>

                <div className="living-memory-context">

                    <div className="living-memory-context-item">
                        <span>CREATOR</span>
                        <strong>{creatorName}</strong>
                    </div>

                    <div className="living-memory-context-item">
                        <span>ACTIVE WORLD</span>
                        <strong>{worldName}</strong>
                    </div>

                    <div className="living-memory-context-item">
                        <span>WORLD RECORDS</span>
                        <strong>{memoryEvents.length}</strong>
                    </div>

                    <button
                        type="button"
                        className="living-memory-refresh"
                        onClick={refreshMemory}
                    >
                        ↻ Refresh memory
                    </button>

                </div>

            </section>

            <section
                className="living-memory-layers"
                aria-label="Living Memory layers"
            >

                {layers.map(layer => (
                    <button
                        key={layer.id}
                        type="button"
                        className={
                            activeLayerId === layer.id
                                ? "living-memory-card is-active"
                                : "living-memory-card"
                        }
                        aria-pressed={activeLayerId === layer.id}
                        onClick={() => setActiveLayerId(layer.id)}
                    >

                        <span
                            className="living-memory-icon"
                            aria-hidden="true"
                        >
                            {layer.icon}
                        </span>

                        <span className="living-memory-title">
                            {layer.title}
                        </span>

                        <span className="living-memory-description">
                            {layer.description}
                        </span>

                        <span className="living-memory-count">
                            {layer.items.length} {layer.items.length === 1 ? "record" : "records"}
                        </span>

                    </button>
                ))}

            </section>

            {activeLayer && (
                <section className="living-memory-detail">

                    <div className="living-memory-detail-header">

                        <div>
                            <div className="living-memory-detail-kicker">
                                SELECTED MEMORY LAYER
                            </div>

                            <h2>{activeLayer.title}</h2>

                            <p>{activeLayer.description}</p>
                        </div>

                        <span className="living-memory-detail-count">
                            {activeLayer.items.length}
                        </span>

                    </div>

                    {activeLayer.items.length > 0 ? (
                        <div className="living-memory-entries">

                            {activeLayer.items.map((item, index) => (
                                <article
                                    className="living-memory-entry"
                                    key={item.id || `${activeLayer.id}-${index}`}
                                >

                                    <div className="living-memory-entry-heading">
                                        <h3>{formatMemoryType(item.title)}</h3>

                                        <time>
                                            {formatMemoryDate(item.createdAt)}
                                        </time>
                                    </div>

                                    <p>{item.message}</p>

                                    {(item.type || item.source || item.importance !== null) && (
                                        <div className="living-memory-entry-meta">

                                            {item.type && (
                                                <span>{formatMemoryType(item.type)}</span>
                                            )}

                                            {item.source && (
                                                <span>{formatMemoryType(item.source)}</span>
                                            )}

                                            {item.importance !== null && (
                                                <span>Importance {item.importance}</span>
                                            )}

                                        </div>
                                    )}

                                </article>
                            ))}

                        </div>
                    ) : (
                        <div className="living-memory-empty">

                            <span className="living-memory-empty-icon">
                                ◌
                            </span>

                            <h3>No records in this layer yet</h3>

                            <p>
                                As you create, explore and evolve your Living World,
                                the system will add real records here. Nothing is
                                generated just to fill the space.
                            </p>

                        </div>
                    )}

                </section>
            )}

            <section className="living-memory-statement">

                <div className="living-memory-statement-label">
                    THE LIVING MEMORY PRINCIPLE
                </div>

                <p>
                    A Living World becomes more intelligent when it can remember
                    what has happened — and use that memory to shape what comes next.
                </p>

            </section>

        </main>
    );
}
