import test from "node:test";
import assert from "node:assert/strict";
import { buildSupabaseRealtimeUrl, hasMatchingRealtimeSubscription } from "./supabaseRealtime.js";

test("builds the Supabase Realtime WebSocket endpoint", () => {
    assert.equal(
        buildSupabaseRealtimeUrl("https://example.supabase.co", "public-key"),
        "wss://example.supabase.co/realtime/v1/websocket?apikey=public-key&vsn=1.0.0"
    );
});

test("preserves a Supabase project URL path prefix", () => {
    assert.equal(
        buildSupabaseRealtimeUrl("https://gateway.example.supabase.co/proxy/", "key value"),
        "wss://gateway.example.supabase.co/proxy/realtime/v1/websocket?apikey=key+value&vsn=1.0.0"
    );
});

test("rejects non-HTTPS and non-Supabase project URLs", () => {
    assert.throws(() => buildSupabaseRealtimeUrl("http://example.supabase.co", "key"), /invalid/i);
    assert.throws(() => buildSupabaseRealtimeUrl("https://example.com", "key"), /invalid/i);
});

test("accepts only database events belonging to the joined subscription", () => {
    const subscriptionIds = new Set([12, 24]);
    assert.equal(hasMatchingRealtimeSubscription({ ids: [24], record: {} }, subscriptionIds), true);
    assert.equal(hasMatchingRealtimeSubscription({ ids: [99], record: {} }, subscriptionIds), false);
    assert.equal(hasMatchingRealtimeSubscription({ record: {} }, subscriptionIds), false);
    assert.equal(hasMatchingRealtimeSubscription({ ids: [12] }, new Set()), false);
});
