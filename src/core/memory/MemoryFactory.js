/*
==========================================

BLINKITA METHOD™

MEMORY FACTORY™

Creates Living Memories™

Version 2.1

==========================================
*/

function createMemoryId() {
    return globalThis.crypto?.randomUUID?.() ||
        `memory-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createMemory({
    type,
    message,
    data = {},
    source = "living_world",
    importance = 1
}) {
    return {
        id: createMemoryId(),
        type,
        message,
        data,
        source,
        importance,
        createdAt: new Date().toISOString()
    };
}
