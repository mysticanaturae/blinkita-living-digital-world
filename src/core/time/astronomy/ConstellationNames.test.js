import test from "node:test";
import assert from "node:assert/strict";
import constellationBounds from "./data/iau-constellation-bounds.json" with { type: "json" };
import { IAU_CONSTELLATION_NAMES } from "./ConstellationNames.js";

test("every IAU constellation boundary ID has an English display name", () => {
    const ids = [...new Set(constellationBounds.features.map(feature => feature.id))].sort();
    assert.equal(ids.length, 88);
    assert.deepEqual(Object.keys(IAU_CONSTELLATION_NAMES).sort(), ids);
    assert.equal(IAU_CONSTELLATION_NAMES.Cet, "Cetus");
    assert.equal(IAU_CONSTELLATION_NAMES.Oph, "Ophiuchus");
});
