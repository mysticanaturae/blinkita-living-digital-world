import test from "node:test";
import assert from "node:assert/strict";
import {
    getCalendarMonthGrid,
    isCalendarDateKey,
    shiftCalendarMonth
} from "./CalendarMonth.js";

test("month grid contains six complete Sunday-first weeks", () => {
    const grid = getCalendarMonthGrid(2027, 0);
    assert.equal(grid.length, 42);
    assert.equal(grid[0].dateKey, "2026-12-27");
    assert.equal(grid[0].date.getUTCDay(), 0);
    assert.equal(grid[34].dateKey, "2027-01-30");
    assert.equal(grid[35].dateKey, "2027-01-31");
    assert.equal(grid[35].inCurrentMonth, true);
    assert.equal(grid[36].inCurrentMonth, false);
});

test("month navigation crosses year boundaries", () => {
    assert.deepEqual(shiftCalendarMonth(2027, 0, -1), { year: 2026, monthIndex: 11 });
    assert.deepEqual(shiftCalendarMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
});

test("date key validation rejects impossible dates", () => {
    assert.equal(isCalendarDateKey("2027-02-28"), true);
    assert.equal(isCalendarDateKey("2027-02-29"), false);
    assert.equal(isCalendarDateKey("2027-13-01"), false);
});
