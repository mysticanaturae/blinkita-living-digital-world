import test from "node:test";
import assert from "node:assert/strict";
import { MARKET_CATEGORIES } from "./MarketStore.js";

test("market categories cover creator offerings", () => {
  assert.ok(MARKET_CATEGORIES.some(item => item.id === "books"));
  assert.ok(MARKET_CATEGORIES.some(item => item.id === "experiences"));
  assert.ok(MARKET_CATEGORIES.some(item => item.id === "services"));
});
