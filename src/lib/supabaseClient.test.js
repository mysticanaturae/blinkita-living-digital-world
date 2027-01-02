import test from "node:test";
import assert from "node:assert/strict";
import { isInvalidRefreshTokenError } from "./supabaseClient.js";

test("recognizes an explicitly invalid refresh token", () => {
  assert.equal(isInvalidRefreshTokenError({
    status: 400,
    code: "refresh_token_not_found",
    message: "Refresh token not found"
  }), true);
});

test("recognizes a refresh token that has already been used", () => {
  assert.equal(isInvalidRefreshTokenError({
    status: 400,
    code: "refresh_token_already_used",
    message: "Refresh token already used"
  }), true);
});

test("does not treat network failures as invalid sessions", () => {
  assert.equal(isInvalidRefreshTokenError(new TypeError("Failed to fetch")), false);
  assert.equal(isInvalidRefreshTokenError({ status: 503, message: "Service unavailable" }), false);
  assert.equal(isInvalidRefreshTokenError({ status: 429, message: "Too many requests" }), false);
});

test("does not clear a session for unrelated client errors", () => {
  assert.equal(isInvalidRefreshTokenError({
    status: 400,
    code: "validation_failed",
    message: "Invalid request"
  }), false);
});
