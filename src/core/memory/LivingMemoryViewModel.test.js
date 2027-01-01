import test from "node:test";
import assert from "node:assert/strict";

import {
    buildLivingMemoryLayers
} from "./LivingMemoryViewModel.js";


test("Living Memory separates stored world, creator, time, birth, discovery and harmony data", () => {
    const worldState = {
        createdAt: "2026-12-01T00:00:00.000Z",
        lastActive: "2026-12-30T00:00:00.000Z",
        memory: {
            events: [
                {
                    id: "memory-1",
                    type: "portal_visit",
                    message: "Creator entered arrival.",
                    createdAt: "2026-12-02T00:00:00.000Z"
                },
                {
                    id: "memory-2",
                    type: "world_discovery",
                    message: "A new discovery awakened.",
                    createdAt: "2026-12-03T00:00:00.000Z"
                },
                {
                    id: "memory-3",
                    type: "world_harmony",
                    message: "A new connection was formed.",
                    createdAt: "2026-12-04T00:00:00.000Z"
                }
            ]
        },
        creator: {
            id: "creator-test",
            createdAt: "2026-11-01T00:00:00.000Z",
            identity: {
                name: "BLANKA",
                archetype: "Creator",
                whoAmI: "I create living worlds.",
                creatorMemory: "A saved creator memory.",
                livingIntelligence: "A saved intelligence note.",
                birthMatrix: {
                    date: "1978-03-10",
                    tone: { number: 12 },
                    sign: { classic: "Ix" },
                    kin: 123
                }
            }
        },
        livingWorld: {
            id: "world-test",
            identity: { name: "BLINKITA" },
            createdAt: "2026-12-01T00:00:00.000Z"
        },
        discovery: {
            history: [{ id: "discovery-1", message: "A discovery record." }],
            level: 1,
            curiosity: 2,
            knowledge: 3,
            possibilities: 4
        },
        harmony: {
            history: [{ id: "harmony-1", message: "A harmony record." }],
            level: 1,
            connections: 2,
            collaborations: 3,
            resonance: 4
        },
        relationships: [{ id: "relationship-1", name: "Creator connection" }]
    };

    const layers = buildLivingMemoryLayers(worldState);
    const byId = Object.fromEntries(layers.map(layer => [layer.id, layer]));

    assert.equal(byId.world.items.length, 3);
    assert.equal(byId.creator.items.length, 4);
    assert.equal(byId.time.items.length, 4);
    assert.equal(byId.birth.items.length, 2);
    assert.equal(byId.discovery.items.length, 2);
    assert.equal(byId.harmony.items.length, 3);

    assert.equal(byId.creator.items[0].message, "BLANKA · Creator");
    assert.match(byId.birth.items[0].message, /12 Ix/);
    assert.equal(byId.world.items[0].message, "A new connection was formed.");
    assert.equal(byId.world.items.at(-1).message, "Creator entered arrival.");
    assert.equal(
        byId.harmony.items.find(item => item.message === "Creator connection").message,
        "Creator connection"
    );
});


test("private Market draft activity appears in World and Time memory without storing listing content", () => {
    const layers = buildLivingMemoryLayers({
        memory: {
            events: [{
                id: "market-draft-event",
                type: "market_draft_saved",
                message: "A private Market book listing draft was saved for: example.pdf.",
                source: "living_world",
                createdAt: "2027-01-01T12:00:00.000Z",
                data: {
                    sourceAssetId: "asset-1",
                    sourceFileName: "example.pdf",
                    draftKind: "book_listing",
                    status: "draft"
                }
            }]
        }
    });
    const byId = Object.fromEntries(layers.map(layer => [layer.id, layer]));
    assert.equal(byId.world.items[0].type, "market_draft_saved");
    assert.match(byId.world.items[0].message, /private Market book listing draft/);
    assert.equal(byId.time.items[0].id, "market-draft-event");
    assert.equal(JSON.stringify(byId.world.items[0]).includes("description"), false);
});


test("an empty world returns empty memory layers without fabricated records", () => {
    const layers = buildLivingMemoryLayers({});
    assert.equal(layers.length, 6);

    for (const layer of layers) {
        assert.deepEqual(layer.items, []);
    }
});
