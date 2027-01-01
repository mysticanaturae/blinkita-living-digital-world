/*
==========================================
BLINKITA METHOD™

EVENT FACTORY™

Creates Living Events™

Version 1.1
==========================================
*/

function createEventId() {
    return globalThis.crypto?.randomUUID?.() ||
        `event-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEvent({ type, source, payload = {} }) {
    return {
        id: createEventId(),
        type,
        source,
        payload,
        timestamp: new Date().toISOString()
    };
}
