import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
};

const { Ambassadors } = await import("./Ambassadors.js");

test("Ambassador presence requires explicit consent and a user-entered coarse location", () => {
    assert.equal(Ambassadors.join({
        creatorId: "creator-1",
        displayName: "Creator",
        locality: "Hopkins",
        country: "Belize"
    }).reason, "consent-required");

    const result = Ambassadors.join({
        creatorId: "creator-1",
        displayName: "Creator One",
        locality: "Hopkins",
        country: "Belize",
        consent: true
    });
    assert.equal(result.ok, true);
    assert.equal(Ambassadors.list().length, 1);
    assert.equal(Ambassadors.getPublicLights()[0].locality, "Hopkins");
    assert.equal("latitude" in result.ambassador, false);
    assert.equal("longitude" in result.ambassador, false);
});

test("Ambassador can update their public presence and withdraw from discovery", () => {
    Ambassadors.join({
        creatorId: "creator-2",
        displayName: "Creator Two",
        locality: "Belmopan",
        country: "Belize",
        consent: true
    });
    const updated = Ambassadors.join({
        creatorId: "creator-2",
        displayName: "Creator Two",
        locality: "San Ignacio",
        country: "Belize",
        consent: true
    });
    assert.equal(updated.ambassador.locality, "San Ignacio");
    assert.equal(Ambassadors.list().length, 2);

    assert.equal(Ambassadors.leave("creator-2").ok, true);
    assert.equal(Ambassadors.list().length, 1);
    assert.equal(Ambassadors.getByCreator("creator-2").discoverable, false);
});
