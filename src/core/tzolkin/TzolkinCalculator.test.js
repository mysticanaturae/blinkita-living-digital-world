import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateLivingTime,
    calculateTzolkin
} from "./TzolkinCalculator.js";


test("the traditional GMT anchor date is 4 Ajaw, Kin 160", () => {
    const result = calculateTzolkin(
        new Date("2012-12-21T00:00:00.000Z")
    );

    assert.equal(result.kin, 160);
    assert.equal(result.tone.number, 4);
    assert.equal(result.sign.classic, "Ajaw");
    assert.equal(result.signature, "4 Ahau");
});


test("the Tzolkin sequence advances one position per UTC day", () => {
    const first = calculateTzolkin("2012-12-21");
    const next = calculateTzolkin("2012-12-22");

    assert.equal(next.kin, first.kin + 1);
    assert.equal(next.tone.number, 5);
    assert.equal(next.sign.classic, "Imix");
});


test("Living Time accepts both stored numeric and matrix object shapes", () => {
    const daily = calculateTzolkin("2012-12-21");

    const numericBirth = calculateLivingTime(
        { tone: 12, sign: "Ix", signIndex: 13 },
        {
            tone: daily.tone.number,
            signIndex: daily.sign.index
        }
    );

    const matrixBirth = calculateLivingTime(
        { tone: { number: 12 }, sign: { index: 13, classic: "Ix" } },
        daily
    );

    assert.deepEqual(
        {
            tone: numericBirth.tone,
            sign: numericBirth.sign.classic,
            signIndex: numericBirth.signIndex
        },
        {
            tone: 3,
            sign: "Ix",
            signIndex: 13
        }
    );

    assert.deepEqual(
        {
            tone: matrixBirth.tone,
            sign: matrixBirth.sign.classic,
            signIndex: matrixBirth.signIndex
        },
        {
            tone: 3,
            sign: "Ix",
            signIndex: 13
        }
    );
});
