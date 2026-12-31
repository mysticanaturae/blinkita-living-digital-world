const hasValue = value =>
    value !== undefined &&
    value !== null &&
    String(value).trim() !== "";


function recordToView(record, layerId, index, fallbackTitle) {
    if (typeof record === "string") {
        return {
            id: `${layerId}-${index}`,
            title: fallbackTitle,
            message: record,
            createdAt: null,
            type: null,
            source: null,
            importance: null
        };
    }

    if (!record || typeof record !== "object") {
        return null;
    }

    const dataMessage = record.data
        ? JSON.stringify(record.data)
        : "";

    return {
        id: record.id ?? `${layerId}-${index}`,
        title: record.title || record.type || fallbackTitle,
        message:
            record.message ||
            record.description ||
            record.content ||
            record.value ||
            record.name ||
            dataMessage ||
            "A record exists, but it has no written description.",
        createdAt:
            record.createdAt ||
            record.timestamp ||
            record.date ||
            null,
        type: record.type || null,
        source: record.source || null,
        importance:
            Number.isFinite(record.importance)
                ? record.importance
                : null
    };
}


function normalizeRecords(records, layerId, fallbackTitle) {
    return (Array.isArray(records) ? records : [])
        .map((record, index) =>
            recordToView(record, layerId, index, fallbackTitle)
        )
        .filter(Boolean);
}


function dateValue(value) {
    if (!value) {
        return 0;
    }

    if (typeof value === "number") {
        return value < 1000000000000
            ? value * 1000
            : value;
    }

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
}


function newestFirst(records) {
    return [...records].sort(
        (a, b) => dateValue(b.createdAt) - dateValue(a.createdAt)
    );
}


export function buildLivingMemoryLayers(worldState = {}) {
    const memoryEvents = Array.isArray(worldState.memory?.events)
        ? worldState.memory.events
        : Array.isArray(worldState.memory)
            ? worldState.memory
            : [];

    const creator = worldState.creator || {};
    const identity = creator.identity || {};
    const activeWorld = worldState.livingWorld || {};
    const discovery = worldState.discovery || {};
    const harmony = worldState.harmony || {};

    const worldItems = newestFirst(
        normalizeRecords(
            memoryEvents,
            "world",
            "World memory"
        )
    );

    const creatorItems = [];

    if (hasValue(identity.name) || hasValue(identity.archetype)) {
        creatorItems.push({
            id: "creator-identity",
            title: "Creator identity",
            message: [identity.name, identity.archetype]
                .filter(hasValue)
                .join(" · "),
            createdAt: creator.updatedAt || creator.createdAt || null,
            type: "creator_identity",
            source: "creator_profile",
            importance: null
        });
    }

    [
        ["whoAmI", "Who I Am"],
        ["description", "Creator description"],
        ["creatorMemory", "Creator memory"],
        ["livingIntelligence", "Living Intelligence notes"]
    ].forEach(([field, title]) => {
        if (hasValue(identity[field])) {
            creatorItems.push({
                id: `creator-${field}`,
                title,
                message: identity[field],
                createdAt:
                    identity[`${field}UpdatedAt`] ||
                    creator.updatedAt ||
                    null,
                type: "creator_memory",
                source: "creator_profile",
                importance: null
            });
        }
    });

    const timeItems = normalizeRecords(
        memoryEvents.filter(event =>
            event && (
                hasValue(event.createdAt) ||
                hasValue(event.timestamp) ||
                hasValue(event.date)
            )
        ),
        "time",
        "Recorded moment"
    );

    if (hasValue(worldState.lastActive)) {
        timeItems.unshift({
            id: "time-last-active",
            title: "Last active",
            message: "The Living World was last updated.",
            createdAt: worldState.lastActive,
            type: "world_activity",
            source: "world_state",
            importance: null
        });
    }

    const birthItems = [];
    const birthMatrix = identity.birthMatrix;

    if (birthMatrix && typeof birthMatrix === "object") {
        const tone = typeof birthMatrix.tone === "object"
            ? birthMatrix.tone?.number
            : birthMatrix.tone;
        const sign = typeof birthMatrix.sign === "object"
            ? birthMatrix.sign?.classic || birthMatrix.sign?.name
            : birthMatrix.sign;
        const signature = [tone, sign].filter(hasValue).join(" ");

        birthItems.push({
            id: "creator-birth-matrix",
            title: "Creator birth matrix",
            message: [
                signature,
                birthMatrix.kin ? `Kin ${birthMatrix.kin}` : "",
                birthMatrix.date || ""
            ].filter(hasValue).join(" · "),
            createdAt: birthMatrix.date || creator.createdAt || null,
            type: "birth_matrix",
            source: "creator_profile",
            importance: null
        });
    }

    if (hasValue(activeWorld.createdAt)) {
        birthItems.push({
            id: "living-world-origin",
            title: "Living World origin",
            message:
                activeWorld.identity?.name ||
                "The Living World was created.",
            createdAt: activeWorld.createdAt,
            type: "world_origin",
            source: "living_world",
            importance: null
        });
    }

    const discoveryEvents = memoryEvents.filter(event =>
        String(event?.type || "").toLowerCase().includes("discovery")
    );

    const discoveryItems = [
        ...normalizeRecords(
            discovery.history,
            "discovery-history",
            "Discovery"
        ),
        ...normalizeRecords(
            discoveryEvents,
            "discovery-event",
            "Discovery memory"
        )
    ];

    if (
        discoveryItems.length === 0 &&
        [discovery.level, discovery.curiosity, discovery.knowledge, discovery.possibilities]
            .some(value => Number(value) > 0)
    ) {
        discoveryItems.push({
            id: "discovery-state",
            title: "Discovery state",
            message: [
                `Level: ${discovery.level || 0}`,
                `Curiosity: ${discovery.curiosity || 0}`,
                `Knowledge: ${discovery.knowledge || 0}`,
                `Possibilities: ${discovery.possibilities || 0}`
            ].join(" · "),
            createdAt: null,
            type: "discovery_state",
            source: "world_state",
            importance: null
        });
    }

    const harmonyEvents = memoryEvents.filter(event => {
        const type = String(event?.type || "").toLowerCase();
        return type.includes("harmony") || type.includes("relationship");
    });

    const harmonyItems = [
        ...normalizeRecords(
            harmony.history,
            "harmony-history",
            "Harmony"
        ),
        ...normalizeRecords(
            worldState.relationships,
            "relationship",
            "Relationship"
        ),
        ...normalizeRecords(
            harmonyEvents,
            "harmony-event",
            "Harmony memory"
        )
    ];

    if (
        harmonyItems.length === 0 &&
        [harmony.level, harmony.connections, harmony.collaborations, harmony.resonance]
            .some(value => Number(value) > 0)
    ) {
        harmonyItems.push({
            id: "harmony-state",
            title: "Harmony state",
            message: [
                `Level: ${harmony.level || 0}`,
                `Connections: ${harmony.connections || 0}`,
                `Collaborations: ${harmony.collaborations || 0}`,
                `Resonance: ${harmony.resonance || 0}`
            ].join(" · "),
            createdAt: null,
            type: "harmony_state",
            source: "world_state",
            importance: null
        });
    }

    const orderedTimeItems = newestFirst(timeItems);
    const orderedDiscoveryItems = newestFirst(discoveryItems);
    const orderedHarmonyItems = newestFirst(harmonyItems);

    return [
        {
            id: "world",
            icon: "◉",
            title: "WORLD MEMORY",
            description: "What your Living World has experienced, created and become.",
            items: worldItems
        },
        {
            id: "creator",
            icon: "✦",
            title: "CREATOR MEMORY",
            description: "The ideas, decisions, discoveries and evolution behind your creation.",
            items: creatorItems
        },
        {
            id: "time",
            icon: "◌",
            title: "TIME MEMORY",
            description: "The moments, cycles and changes through which your world evolves.",
            items: orderedTimeItems
        },
        {
            id: "birth",
            icon: "∞",
            title: "BIRTH MEMORY",
            description: "The original conditions, intention and identity from which a world began.",
            items: birthItems
        },
        {
            id: "discovery",
            icon: "◇",
            title: "DISCOVERY MEMORY",
            description: "What your world learns as it is explored.",
            items: orderedDiscoveryItems
        },
        {
            id: "harmony",
            icon: "⌘",
            title: "HARMONY MEMORY",
            description: "Patterns, relationships and connections that emerge over time.",
            items: orderedHarmonyItems
        }
    ];
}
