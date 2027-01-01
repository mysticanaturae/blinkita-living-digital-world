import { supabaseConfig, getSupabaseConfigurationStatus } from "./supabaseConfig.js";
import { getSession } from "./supabaseClient.js";

const CHANNEL_PREFIX = "realtime:blinkita-circle-discussions:";
const RECONNECT_DELAYS = [1000, 2000, 5000, 10000];

export function buildSupabaseRealtimeUrl(projectUrl = supabaseConfig.url, anonKey = supabaseConfig.anonKey) {
    const url = new URL(projectUrl);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) {
        throw new Error("The Supabase project URL is invalid.");
    }
    url.protocol = "wss:";
    url.pathname = `${url.pathname.replace(/\/$/, "")}/realtime/v1/websocket`;
    url.search = "";
    url.searchParams.set("apikey", anonKey);
    url.searchParams.set("vsn", "1.0.0");
    return url.toString();
}

/**
 * Subscribe to database changes for one Circle. Postgres RLS remains the
 * authorization boundary; the channel filter only narrows the event stream.
 */
export function subscribeToCircleMessages(circleId, { onChange, onStatus } = {}) {
    let stopped = false;
    let socket = null;
    let heartbeatTimer = null;
    let tokenTimer = null;
    let reconnectTimer = null;
    let reconnectAttempt = 0;
    let messageRef = 0;
    let joinRef = "";
    let currentAccessToken = "";
    let joined = false;

    const id = String(circleId || "").trim();
    const setStatus = (status) => {
        if (!stopped && typeof onStatus === "function") onStatus(status);
    };

    function clearConnectionTimers() {
        if (heartbeatTimer) globalThis.clearInterval(heartbeatTimer);
        if (tokenTimer) globalThis.clearInterval(tokenTimer);
        heartbeatTimer = null;
        tokenTimer = null;
    }

    function send(topic, event, payload, ref, activeJoinRef = joinRef) {
        if (!socket || socket.readyState !== globalThis.WebSocket.OPEN) return false;
        socket.send(JSON.stringify({
            topic,
            event,
            payload,
            ref: String(ref ?? ++messageRef),
            join_ref: activeJoinRef || null
        }));
        return true;
    }

    function scheduleReconnect() {
        if (stopped || reconnectTimer) return;
        joined = false;
        clearConnectionTimers();
        const delay = RECONNECT_DELAYS[Math.min(reconnectAttempt, RECONNECT_DELAYS.length - 1)];
        reconnectAttempt += 1;
        setStatus("reconnecting");
        reconnectTimer = globalThis.setTimeout(() => {
            reconnectTimer = null;
            connect();
        }, delay);
    }

    async function connect() {
        if (stopped || !id) return;
        const configStatus = getSupabaseConfigurationStatus();
        if (!configStatus.configured) {
            setStatus("offline");
            return;
        }

        setStatus(reconnectAttempt ? "reconnecting" : "connecting");
        try {
            const session = await getSession();
            if (stopped) return;
            if (!session?.access_token) {
                setStatus("offline");
                return;
            }

            currentAccessToken = session.access_token;
            socket = new globalThis.WebSocket(buildSupabaseRealtimeUrl());
            const activeSocket = socket;

            activeSocket.onopen = () => {
                if (stopped || socket !== activeSocket) return;
                joinRef = String(++messageRef);
                joined = false;
                send(CHANNEL_PREFIX + id, "phx_join", {
                    config: {
                        broadcast: { ack: false, self: false },
                        presence: { key: "" },
                        postgres_changes: [{
                            event: "*",
                            schema: "public",
                            table: "blinkita_circle_messages",
                            filter: `circle_id=eq.${id}`
                        }]
                    },
                    access_token: currentAccessToken
                }, joinRef, joinRef);

                heartbeatTimer = globalThis.setInterval(() => {
                    if (socket === activeSocket && activeSocket.readyState === globalThis.WebSocket.OPEN) {
                        send("phoenix", "heartbeat", {}, ++messageRef, null);
                    }
                }, 25000);

                tokenTimer = globalThis.setInterval(async () => {
                    if (stopped || socket !== activeSocket || !joined) return;
                    try {
                        const refreshed = await getSession();
                        if (refreshed?.access_token && refreshed.access_token !== currentAccessToken) {
                            currentAccessToken = refreshed.access_token;
                            send(CHANNEL_PREFIX + id, "access_token", {
                                access_token: currentAccessToken
                            }, ++messageRef);
                        }
                    } catch {
                        setStatus("reconnecting");
                        activeSocket.close();
                    }
                }, 45000);
            };

            activeSocket.onmessage = (event) => {
                if (stopped || socket !== activeSocket) return;
                let frame;
                try {
                    frame = JSON.parse(event.data);
                } catch {
                    return;
                }
                if (frame.topic !== CHANNEL_PREFIX + id && frame.topic !== "phoenix") return;

                if (frame.event === "phx_reply" && frame.ref === joinRef) {
                    if (frame.payload?.status === "ok") {
                        joined = true;
                        reconnectAttempt = 0;
                        setStatus("connected");
                    } else {
                        setStatus("offline");
                        activeSocket.close();
                    }
                    return;
                }

                if (frame.event === "system" && frame.payload?.extension === "postgres_changes") {
                    const message = String(frame.payload.message || "").toLowerCase();
                    if (frame.payload.status === "ok" || message.includes("subscribed to postgresql")) {
                        setStatus("connected");
                    } else {
                        setStatus("offline");
                    }
                    return;
                }

                if (frame.event === "postgres_changes" && joined) {
                    if (typeof onChange === "function") onChange(frame.payload);
                    return;
                }

                if (frame.event === "phx_error" || frame.event === "phx_close") {
                    activeSocket.close();
                }
            };

            activeSocket.onerror = () => {
                if (!stopped && socket === activeSocket) setStatus("reconnecting");
            };
            activeSocket.onclose = () => {
                if (socket !== activeSocket) return;
                clearConnectionTimers();
                joined = false;
                if (!stopped) scheduleReconnect();
            };
        } catch (error) {
            setStatus("offline");
            scheduleReconnect();
        }
    }

    if (!id) {
        setStatus("offline");
    } else if (typeof globalThis.WebSocket !== "function") {
        setStatus("offline");
    } else {
        connect();
    }

    return () => {
        stopped = true;
        clearConnectionTimers();
        if (reconnectTimer) globalThis.clearTimeout(reconnectTimer);
        reconnectTimer = null;
        if (socket && socket.readyState === globalThis.WebSocket.OPEN) {
            send(CHANNEL_PREFIX + id, "phx_leave", {}, ++messageRef);
        }
        if (socket) {
            socket.onopen = null;
            socket.onmessage = null;
            socket.onerror = null;
            socket.onclose = null;
            socket.close();
        }
        socket = null;
    };
}
