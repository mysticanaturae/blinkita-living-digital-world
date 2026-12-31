const WORLD_STATE_FIELDS = [
    "id",
    "createdAt",
    "currentPortal",
    "visitedPortals",
    "completedPortals",
    "progress",
    "status",
    "evolution",
    "journey",
    "memory",
    "portalAnswers",
    "portalResponses",
    "relationships",
    "harmony",
    "discovery",
    "creations",
    "authenticity",
    "governance",
    "intelligence",
    "decision",
    "action",
    "lastActive"
];


function isRecord(value) {
    return Boolean(
        value &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}


function cloneSerializable(value) {
    if (value === undefined) {
        return undefined;
    }

    try {
        return JSON.parse(JSON.stringify(value));
    } catch {
        return value;
    }
}


function memoryEventsFrom(value) {
    if (Array.isArray(value?.events)) {
        return value.events;
    }

    if (Array.isArray(value)) {
        return value;
    }

    return [];
}


export function createEmptyWorldState(world = {}) {
    const now = new Date().toISOString();
    const record = world.record || {};

    return {
        id: world.id || `world-state-${Date.now()}`,
        createdAt: world.createdAt || now,
        livingWorld: world,
        currentPortal: record.currentPortal || "world-seed",
        visitedPortals: Array.isArray(record.visitedPortals)
            ? [...record.visitedPortals]
            : [],
        completedPortals: Array.isArray(record.completedPortals)
            ? [...record.completedPortals]
            : [],
        progress: Number(record.progress) || 0,
        status: record.status || "seed",
        evolution: {
            stage: world.evolution?.stage || "seed",
            history: Array.isArray(world.evolution?.history)
                ? [...world.evolution.history]
                : [],
            milestones: Array.isArray(world.evolution?.milestones)
                ? [...world.evolution.milestones]
                : [],
            level: Number(world.evolution?.level) || 0
        },
        journey: {
            stage: world.journey?.stage || "beginning",
            milestones: Array.isArray(world.journey?.milestones)
                ? [...world.journey.milestones]
                : []
        },
        memory: {
            events: cloneSerializable(memoryEventsFrom(world.memory))
        },
        portalAnswers: {},
        portalResponses: {},
        relationships: Array.isArray(world.relationships)
            ? [...world.relationships]
            : [],
        harmony: {
            level: 0,
            connections: 0,
            collaborations: 0,
            resonance: 0,
            history: []
        },
        discovery: {
            level: 0,
            curiosity: 0,
            knowledge: 0,
            possibilities: 0,
            creations: 0,
            history: []
        },
        creations: [],
        authenticity: {
            level: 0,
            history: []
        },
        governance: {
            decisions: 0,
            evaluations: [],
            history: []
        },
        intelligence: {
            level: 0,
            insights: [],
            history: []
        },
        decision: {
            choices: [],
            history: []
        },
        action: {
            executed: 0,
            history: []
        },
        lastActive: now
    };
}


export function createWorldStateSnapshot(worldState = {}) {
    const snapshot = {};

    WORLD_STATE_FIELDS.forEach(field => {
        if (worldState[field] !== undefined) {
            snapshot[field] = cloneSerializable(worldState[field]);
        }
    });

    snapshot.memory = {
        events: cloneSerializable(memoryEventsFrom(worldState.memory))
    };

    return snapshot;
}


export function restoreWorldStateSnapshot(
    world,
    creator,
    worldBuilderExperience
) {
    const defaults = createEmptyWorldState(world);
    const savedSnapshot = isRecord(world?.stateSnapshot)
        ? world.stateSnapshot
        : {};

    const restored = {
        ...defaults,
        ...savedSnapshot,
        livingWorld: world,
        creator,
        worldBuilderExperience,
        lastActive: new Date().toISOString()
    };

    restored.visitedPortals = Array.isArray(restored.visitedPortals)
        ? restored.visitedPortals
        : [];

    restored.completedPortals = Array.isArray(restored.completedPortals)
        ? restored.completedPortals
        : [];

    restored.portalAnswers = isRecord(restored.portalAnswers)
        ? restored.portalAnswers
        : {};

    restored.portalResponses = isRecord(restored.portalResponses)
        ? restored.portalResponses
        : {};

    restored.memory = {
        events: [...memoryEventsFrom(restored.memory)]
    };

    restored.relationships = Array.isArray(restored.relationships)
        ? restored.relationships
        : [];

    restored.creations = Array.isArray(restored.creations)
        ? restored.creations
        : [];

    [
        "evolution",
        "journey",
        "harmony",
        "discovery",
        "authenticity",
        "governance",
        "intelligence",
        "decision",
        "action"
    ].forEach(field => {
        restored[field] = {
            ...defaults[field],
            ...(isRecord(restored[field]) ? restored[field] : {})
        };
    });

    return restored;
}
