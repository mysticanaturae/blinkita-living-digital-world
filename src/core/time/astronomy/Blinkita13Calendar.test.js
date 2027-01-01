import test from "node:test";
import assert from "node:assert/strict";

import {
    BLINKITA_13_CALENDAR,
    getBlinkita13PeriodDayCount,
    getBlinkita13PeriodForDate,
    validateBlinkita13Calendar
} from "./Blinkita13Calendar.js";

test("BLINKITA 13 contains 13 contiguous, inclusive calendar periods", () => {
    const result = validateBlinkita13Calendar();

    assert.deepEqual(result, { valid: true, errors: [] });
    assert.equal(BLINKITA_13_CALENDAR.periods.length, 13);
    assert.equal(BLINKITA_13_CALENDAR.periods.reduce(
        (total, period) => total + getBlinkita13PeriodDayCount(period),
        0
    ), 365);
});

test("period lookup follows the source calendar's Belize date boundaries", () => {
    assert.equal(getBlinkita13PeriodForDate("2026-12-18").constellationId, "Sgr");
    assert.equal(getBlinkita13PeriodForDate("2027-06-21").constellationId, "Gem");
    assert.equal(getBlinkita13PeriodForDate("2027-11-30").constellationId, "Oph");
    assert.equal(getBlinkita13PeriodForDate("2027-12-18"), null);
});

test("period lookup rejects invalid dates rather than silently normalizing them", () => {
    assert.equal(getBlinkita13PeriodForDate("2027-02-29"), null);
    assert.equal(getBlinkita13PeriodForDate("not-a-date"), null);
    assert.equal(getBlinkita13PeriodForDate(new Date("invalid")), null);
});

test("each period's exact solar ingress falls on its declared Belize start date", () => {
    for (const period of BLINKITA_13_CALENDAR.periods) {
        const ingress = new Date(period.sunIngressUtc);
        const localDate = new Intl.DateTimeFormat("en-CA", {
            timeZone: BLINKITA_13_CALENDAR.timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(ingress);

        assert.equal(localDate, period.startDate);
    }
});

test("period validation detects a gap or overlap", () => {
    const broken = {
        ...BLINKITA_13_CALENDAR,
        periods: BLINKITA_13_CALENDAR.periods.map((period, index) =>
            index === 4 ? { ...period, startDate: "2027-04-20" } : period
        )
    };

    assert.equal(validateBlinkita13Calendar(broken).valid, false);
});
