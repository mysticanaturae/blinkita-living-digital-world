import React from "react";
import { PublicMultiverseCloud } from "../../ecosystem/PublicMultiverseCloud.js";
import { subscribeToCircleMessages } from "../../lib/supabaseRealtime.js";

function formatMessageDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

const realtimeLabels = {
    connecting: "CONNECTING",
    connected: "LIVE",
    reconnecting: "RECONNECTING",
    offline: "OFFLINE"
};

export default function CircleDiscussionPanel({ circles = [], signedIn = false }) {
    const [joinedCircles, setJoinedCircles] = React.useState([]);
    const [selectedCircleId, setSelectedCircleId] = React.useState("");
    const [messages, setMessages] = React.useState([]);
    const [draft, setDraft] = React.useState("");
    const [editingId, setEditingId] = React.useState("");
    const [editDraft, setEditDraft] = React.useState("");
    const [notice, setNotice] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const [realtimeStatus, setRealtimeStatus] = React.useState("offline");

    const ownerCircles = circles.filter(circle => circle.isCloud && circle.status === "active");
    const availableCircles = [...ownerCircles, ...joinedCircles]
        .filter((circle, index, list) => list.findIndex(item => item.id === circle.id) === index)
        .filter(circle => circle.status === "active");
    const circleKey = ownerCircles.map(circle => circle.id).sort().join("|");
    const availableCircleIds = availableCircles.map(circle => circle.id).join("|");

    React.useEffect(() => {
        let active = true;
        if (!signedIn) {
            setJoinedCircles([]);
            setMessages([]);
            setSelectedCircleId("");
            return undefined;
        }
        async function refreshMemberships() {
            try {
                const joined = await PublicMultiverseCloud.listMyCircleMemberships();
                if (active) setJoinedCircles(joined);
            } catch (error) {
                if (active) setNotice(error.message || "Your Circle list could not be loaded.");
            }
        }
        const handleMembershipUpdate = () => refreshMemberships();
        window.addEventListener("blinkita-circle-membership-updated", handleMembershipUpdate);
        refreshMemberships();
        return () => {
            active = false;
            window.removeEventListener("blinkita-circle-membership-updated", handleMembershipUpdate);
        };
    }, [signedIn, circleKey]);

    React.useEffect(() => {
        if (!availableCircles.length) {
            setSelectedCircleId("");
            setMessages([]);
            return;
        }
        if (!availableCircles.some(circle => circle.id === selectedCircleId)) {
            setSelectedCircleId(availableCircles[0].id);
        }
    }, [availableCircleIds, selectedCircleId]);

    const loadMessages = React.useCallback(async (circleId = selectedCircleId) => {
        if (!circleId || !signedIn) return;
        setLoading(true);
        try {
            const rows = await PublicMultiverseCloud.listCircleMessages(circleId, { limit: 75 });
            setMessages(rows);
            setNotice("");
        } catch (error) {
            setMessages([]);
            setNotice(error.message || "Circle messages could not be loaded.");
        } finally {
            setLoading(false);
        }
    }, [selectedCircleId, signedIn]);

    const refreshMessages = React.useCallback(async (circleId) => {
        if (!circleId || !signedIn) return;
        try {
            const rows = await PublicMultiverseCloud.listCircleMessages(circleId, { limit: 75 });
            setMessages(rows);
            setNotice("");
        } catch (error) {
            setNotice(error.message || "Circle messages could not be refreshed.");
        }
    }, [signedIn]);

    React.useEffect(() => {
        let active = true;
        let refreshTimer = null;
        if (!selectedCircleId || !signedIn) {
            setMessages([]);
            setRealtimeStatus("offline");
            return undefined;
        }

        setLoading(true);
        setRealtimeStatus("connecting");
        const unsubscribe = subscribeToCircleMessages(selectedCircleId, {
            onChange: () => {
                if (refreshTimer) globalThis.clearTimeout(refreshTimer);
                refreshTimer = globalThis.setTimeout(() => {
                    refreshTimer = null;
                    if (active) refreshMessages(selectedCircleId);
                }, 180);
            },
            onStatus: status => {
                if (active) setRealtimeStatus(status);
            }
        });

        PublicMultiverseCloud.listCircleMessages(selectedCircleId, { limit: 75 })
            .then(rows => {
                if (active) {
                    setMessages(rows);
                    setNotice("");
                }
            })
            .catch(error => {
                if (active) {
                    setMessages([]);
                    setNotice(error.message || "Circle messages could not be loaded.");
                }
            })
            .finally(() => { if (active) setLoading(false); });

        return () => {
            active = false;
            if (refreshTimer) globalThis.clearTimeout(refreshTimer);
            unsubscribe();
        };
    }, [selectedCircleId, signedIn, refreshMessages]);

    async function sendMessage(event) {
        event.preventDefault();
        if (!draft.trim() || !selectedCircleId) return;
        setBusy(true);
        try {
            const message = await PublicMultiverseCloud.createCircleMessage(selectedCircleId, draft);
            if (message) setMessages(previous => [...previous, message]);
            setDraft("");
            setNotice("");
        } catch (error) {
            setNotice(error.message || "Your message could not be sent.");
        } finally {
            setBusy(false);
        }
    }

    async function saveEdit(messageId) {
        setBusy(true);
        try {
            const updated = await PublicMultiverseCloud.updateCircleMessage(messageId, editDraft);
            setMessages(previous => previous.map(message => message.id === messageId ? updated : message));
            setEditingId("");
            setEditDraft("");
            setNotice("");
        } catch (error) {
            setNotice(error.message || "Your message could not be updated.");
        } finally {
            setBusy(false);
        }
    }

    async function deleteMessage(messageId) {
        if (!window.confirm("Delete this message? This cannot be undone.")) return;
        setBusy(true);
        try {
            await PublicMultiverseCloud.deleteCircleMessage(messageId);
            setMessages(previous => previous.filter(message => message.id !== messageId));
            setNotice("Message deleted.");
        } catch (error) {
            setNotice(error.message || "Your message could not be deleted.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="community-circle-discussions">
            <div className="community-circle-discussions-heading">
                <div>
                    <span className="community-circle-eyebrow">CIRCLE DISCUSSIONS</span>
                    <h3>A shared space for conversation</h3>
                    <p>Share ideas and updates inside Circles you own or have joined. Only Circle owners and accepted members can read or post.</p>
                </div>
                <div className="community-circle-discussions-tools">
                    {selectedCircleId && (
                        <>
                            <span className={`community-circle-realtime-status is-${realtimeStatus}`} aria-live="polite">
                                <span aria-hidden="true">●</span> {realtimeLabels[realtimeStatus] || "OFFLINE"}
                            </span>
                            <button type="button" onClick={() => loadMessages()} disabled={loading || busy}>REFRESH</button>
                        </>
                    )}
                </div>
            </div>

            {!signedIn ? (
                <p className="community-circle-discussions-empty">Sign in to your BLINKITA account to open your Circle conversations.</p>
            ) : availableCircles.length === 0 ? (
                <p className="community-circle-discussions-empty">Your Circle conversation space will appear here when you create a cloud Circle or accept an invitation to join one. Browser-only Circles remain local and are not included.</p>
            ) : (
                <>
                    <label className="community-circle-discussions-select-label" htmlFor="community-circle-discussion-select">CHOOSE A CIRCLE</label>
                    <select
                        id="community-circle-discussion-select"
                        value={selectedCircleId}
                        onChange={event => setSelectedCircleId(event.target.value)}
                    >
                        {availableCircles.map(circle => (
                            <option value={circle.id} key={circle.id}>{circle.name}</option>
                        ))}
                    </select>

                    <div className="community-circle-discussion-thread" aria-live="polite">
                        {loading ? (
                            <p className="community-circle-discussions-empty">Loading conversation…</p>
                        ) : messages.length === 0 ? (
                            <p className="community-circle-discussions-empty">This Circle is ready for its first conversation. Start with an idea, a question or an update.</p>
                        ) : messages.map(message => (
                            <article className={`community-circle-message${message.is_mine ? " is-mine" : ""}`} key={message.id}>
                                <div className="community-circle-message-meta">
                                    <strong>{message.is_mine ? "You" : "Circle member"}</strong>
                                    <time dateTime={message.created_at}>{formatMessageDate(message.created_at)}{message.edited_at ? " · edited" : ""}</time>
                                </div>
                                {editingId === message.id ? (
                                    <div className="community-circle-message-edit">
                                        <textarea value={editDraft} maxLength={4000} onChange={event => setEditDraft(event.target.value)} rows={3} />
                                        <div>
                                            <button type="button" onClick={() => saveEdit(message.id)} disabled={busy || !editDraft.trim()}>SAVE</button>
                                            <button type="button" onClick={() => { setEditingId(""); setEditDraft(""); }} disabled={busy}>CANCEL</button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="community-circle-message-body">{message.body}</p>
                                )}
                                {message.is_mine && editingId !== message.id && (
                                    <div className="community-circle-message-actions">
                                        <button type="button" onClick={() => { setEditingId(message.id); setEditDraft(message.body); }}>EDIT</button>
                                        <button type="button" onClick={() => deleteMessage(message.id)} disabled={busy}>DELETE</button>
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>

                    <form className="community-circle-message-composer" onSubmit={sendMessage}>
                        <label htmlFor="community-circle-message-draft">YOUR MESSAGE</label>
                        <textarea
                            id="community-circle-message-draft"
                            value={draft}
                            onChange={event => setDraft(event.target.value)}
                            placeholder="Share an idea, ask a question or post an update…"
                            maxLength={4000}
                            rows={3}
                        />
                        <div className="community-circle-message-composer-footer">
                            <small>{draft.length}/4000 characters</small>
                            <button type="submit" disabled={busy || !draft.trim()}>{busy ? "SENDING…" : "POST MESSAGE"}</button>
                        </div>
                    </form>
                </>
            )}
            {notice && <p className="community-circle-notice" role="status">{notice}</p>}
        </section>
    );
}
