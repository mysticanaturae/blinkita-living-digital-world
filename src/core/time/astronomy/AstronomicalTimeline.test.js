import test from "node:test";
import assert from "node:assert/strict";

import planetaryEvents2027 from "./data/planetary-events-2027.json" with { type: "json" };
import { BLINKITA_13_CALENDAR } from "./Blinkita13Calendar.js";
import {
    buildConstellationTimeline,
    getConstellationForInstant,
    getPlanetaryConstellationSnapshot,
    PLANETARY_BODY_ORDER
} from "./AstronomicalTimeline.js";

test("all ten planetary bodies have complete, contiguous UTC constellation timelines", () => {
    for (const body of PLANETARY_BODY_ORDER) {
        const timeline = buildConstellationTimeline(planetaryEvents2027, body);
        assert.equal(timeline.valid, true, `${body}: ${timeline.errors.join("; ")}`);
        assert.ok(timeline.segments.length > 0);
        assert.equal(timeline.segments[0].startUtc, planetaryEvents2027.period.startUtc);
        assert.equal(timeline.segments.at(-1).endExclusiveUtc, planetaryEvents2027.period.endExclusiveUtc);

        for (let index = 1; index < timeline.segments.length; index += 1) {
            assert.equal(
                timeline.segments[index - 1].endExclusiveUtc,
                timeline.segments[index].startUtc
            );
        }

        const totalDuration = timeline.segments.reduce((sum, segment) => sum + segment.durationMs, 0);
        assert.equal(
            totalDuration,
            Date.parse(planetaryEvents2027.period.endExclusiveUtc)
                - Date.parse(planetaryEvents2027.period.startUtc)
        );
    }
});

test("planetary constellation lookup replays verified transitions at exact UTC instants", () => {
    const firstSunIngress = planetaryEvents2027.events
        .filter(event => event.body === "sun")
        .sort((a, b) => a.utc.localeCompare(b.utc))[0];
    const before = getConstellationForInstant(
        planetaryEvents2027,
        "sun",
        new Date(Date.parse(firstSunIngress.utc) - 60_000)
    );
    const after = getConstellationForInstant(planetaryEvents2027, "sun", firstSunIngress.utc);

    assert.equal(before.constellation, firstSunIngress.from);
    assert.equal(after.constellation, firstSunIngress.to);
});

test("all 13 Sun ingress instants agree with the BLINKITA 13 calendar periods", () => {
    for (const period of BLINKITA_13_CALENDAR.periods) {
        const state = getConstellationForInstant(
            planetaryEvents2027,
            "sun",
            period.sunIngressUtc
        );
        assert.equal(state?.constellation, period.constellationId, period.id);
    }
});

test("the current planetary snapshot contains ten bodies and respects coverage limits", () => {
    const snapshot = getPlanetaryConstellationSnapshot(
        planetaryEvents2027,
        "2027-01-01T12:00:00Z"
    );
    assert.equal(snapshot.length, 10);
    assert.equal(snapshot.find(item => item.body === "uranus")?.constellation, "Tau");
    assert.equal(snapshot.find(item => item.body === "neptune")?.constellation, "Psc");
    assert.equal(snapshot.find(item => item.body === "pluto")?.constellation, "Cap");
    assert.equal(getConstellationForInstant(
        planetaryEvents2027,
        "sun",
        "2028-01-01T00:00:00Z"
    ), null);
});
