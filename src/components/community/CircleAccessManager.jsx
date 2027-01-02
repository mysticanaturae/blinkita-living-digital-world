import React from "react";
import { useSearchParams } from "react-router-dom";
import { PublicMultiverseCloud } from "../../ecosystem/PublicMultiverseCloud.js";

function invitationState(invitation) {
    if (invitation.accepted_at) return "Accepted";
    if (invitation.revoked_at) return "Revoked";
    if (new Date(invitation.expires_at).getTime() <= Date.now()) return "Expired";
    return "Pending";
}

export default function CircleAccessManager({ circles = [], signedIn = false, linked = false, onRefresh }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const invitationToken = searchParams.get("invite") || "";
    const [notice, setNotice] = React.useState("");
    const [busyId, setBusyId] = React.useState("");
    const [circleData, setCircleData] = React.useState({});
    const [joinedCircles, setJoinedCircles] = React.useState([]);
    const [generatedLink, setGeneratedLink] = React.useState("");
    const inviteCircleIds = circles.filter(circle => circle.isCloud && !circle.isJoined && circle.status === "active").map(circle => circle.id).join("|");

    React.useEffect(() => {
        let active = true;
        if (!invitationToken) return undefined;
        if (!signedIn) {
            setNotice("A Circle invitation is waiting. Sign in to your BLINKITA account, then return to this link to accept it.");
            return undefined;
        }
        (async () => {
            setBusyId("accept");
            try {
                const accepted = await PublicMultiverseCloud.acceptCircleInvitation(invitationToken);
                if (!active) return;
                setNotice(accepted?.circle_name
                    ? `You have joined “${accepted.circle_name}”.`
                    : "Your Circle invitation has been accepted.");
                const next = new URLSearchParams(searchParams);
                next.delete("invite");
                setSearchParams(next, { replace: true });
                const memberships = await PublicMultiverseCloud.listMyCircleMemberships();
                if (active) setJoinedCircles(memberships);
                window.dispatchEvent(new CustomEvent("blinkita-circle-membership-updated"));
                onRefresh?.();
            } catch (error) {
                if (active) setNotice(error.message || "The Circle invitation could not be accepted.");
            } finally {
                if (active) setBusyId("");
            }
        })();
        return () => { active = false; };
    }, [invitationToken, signedIn]);

    React.useEffect(() => {
        let active = true;
        if (!signedIn) return undefined;
        (async () => {
            try {
                const [memberships, details] = await Promise.all([
                    PublicMultiverseCloud.listMyCircleMemberships(),
                    linked ? Promise.all(circles.filter(circle => circle.isCloud && circle.status === "active").map(async circle => {
                        const [invitations, members] = await Promise.all([
                            PublicMultiverseCloud.listMyCircleInvitations(circle.id),
                            PublicMultiverseCloud.listMyCircleMembers(circle.id)
                        ]);
                        return [circle.id, { invitations, members }];
                    })) : Promise.resolve([])
                ]);
                if (!active) return;
                setJoinedCircles(memberships);
                setCircleData(Object.fromEntries(details));
            } catch (error) {
                if (active) setNotice(error.message || "Circle access details could not be loaded.");
            }
        })();
        return () => { active = false; };
    }, [inviteCircleIds, signedIn, linked]);

    async function createInvitation(circle) {
        setBusyId(circle.id);
        setNotice("");
        try {
            const invitation = await PublicMultiverseCloud.createMyCircleInvitation(circle.id);
            const url = new URL("/world/community", window.location.origin);
            url.searchParams.set("invite", invitation.token);
            setGeneratedLink(url.toString());
            const current = circleData[circle.id] || {};
            setCircleData(previous => ({
                ...previous,
                [circle.id]: {
                    ...current,
                    invitations: [{ ...invitation, created_at: new Date().toISOString(), accepted_at: null, revoked_at: null }, ...(current.invitations || [])]
                }
            }));
            setNotice("Invitation created. Share this private link only with the person you want to invite. It expires in 7 days and can be used once.");
        } catch (error) {
            setNotice(error.message || "The invitation could not be created.");
        } finally {
            setBusyId("");
        }
    }

    async function revokeInvitation(circleId, invitationId) {
        setBusyId(invitationId);
        try {
            await PublicMultiverseCloud.revokeMyCircleInvitation(invitationId);
            setCircleData(previous => ({
                ...previous,
                [circleId]: {
                    ...previous[circleId],
                    invitations: (previous[circleId]?.invitations || []).map(item =>
                        item.id === invitationId ? { ...item, revoked_at: new Date().toISOString() } : item
                    )
                }
            }));
            setNotice("The invitation has been revoked.");
        } catch (error) {
            setNotice(error.message || "The invitation could not be revoked.");
        } finally {
            setBusyId("");
        }
    }

    async function removeMember(circleId, memberUserId) {
        setBusyId(memberUserId);
        try {
            await PublicMultiverseCloud.removeMyCircleMember(circleId, memberUserId);
            setCircleData(previous => ({
                ...previous,
                [circleId]: {
                    ...previous[circleId],
                    members: (previous[circleId]?.members || []).filter(member => member.member_user_id !== memberUserId)
                }
            }));
            setNotice("The member has been removed from this Circle.");
        } catch (error) {
            setNotice(error.message || "The member could not be removed.");
        } finally {
            setBusyId("");
        }
    }

    async function copyInvitation() {
        try {
            await navigator.clipboard.writeText(generatedLink);
            setNotice("Invitation link copied. Share it privately with your invited guest.");
        } catch {
            setNotice("Copy is unavailable in this browser. Select and copy the invitation link below.");
        }
    }

    if (!signedIn) {
        return (
            <section className="community-circle-access">
                <div className="community-circle-access-heading">
                    <span className="community-circle-eyebrow">CIRCLE ACCESS</span>
                    <h3>Invitations and membership</h3>
                </div>
                <p>Sign in to your BLINKITA account to accept invitations and manage Circle access.</p>
                {notice && <p className="community-circle-notice" role="status">{notice}</p>}
            </section>
        );
    }

    return (
        <section className="community-circle-access">
            <div className="community-circle-access-heading">
                <div>
                    <span className="community-circle-eyebrow">CIRCLE ACCESS</span>
                    <h3>Invitations and membership</h3>
                    <p>Create private, one-use invitation links for invite-only Circles. Members must sign in to accept.</p>
                </div>
                <span className="community-circle-access-count">{joinedCircles.length} joined</span>
            </div>

            {notice && <p className="community-circle-notice" role="status">{notice}</p>}
            {generatedLink && (
                <div className="community-circle-invite-link">
                    <label htmlFor="community-circle-invite-url">PRIVATE INVITATION LINK</label>
                    <input id="community-circle-invite-url" value={generatedLink} readOnly onFocus={event => event.target.select()} />
                    <button type="button" className="community-circle-submit" onClick={copyInvitation}>COPY INVITATION LINK</button>
                    <small>This link grants access to one person who uses it first. Do not post it publicly.</small>
                </div>
            )}

            {!linked && <p>Joined Circles belong to your BLINKITA account. Link a Creator identity only if you also want to create and manage Circles as an owner.</p>}
            {linked && circles.filter(circle => circle.isCloud && circle.status === "active").length > 0 && (
                <div className="community-circle-access-grid">
                    {circles.filter(circle => circle.isCloud && circle.status === "active").map(circle => {
                        const data = circleData[circle.id] || { invitations: [], members: [] };
                        return (
                            <article className="community-circle-access-card" key={circle.id}>
                                <div className="community-circle-access-card-heading">
                                    <h4>{circle.name}</h4>
                                    <span>{data.members.length} {data.members.length === 1 ? "member" : "members"}</span>
                                </div>
                                {circle.visibility === "invite-only" ? (
                                    <button type="button" className="community-circle-submit" onClick={() => createInvitation(circle)} disabled={!!busyId}>
                                        {busyId === circle.id ? "CREATING…" : "CREATE INVITATION"}
                                    </button>
                                ) : <p className="community-circle-access-paused">New invitations are paused while this Circle is not set to invite-only. Existing links cannot be accepted in this visibility mode.</p>}
                                {data.invitations.length > 0 && (
                                    <div className="community-circle-access-list">
                                        <strong>INVITATIONS</strong>
                                        {data.invitations.map(invitation => (
                                            <div className="community-circle-access-row" key={invitation.id}>
                                                <span>{invitationState(invitation)}</span>
                                                {!invitation.accepted_at && !invitation.revoked_at && invitationState(invitation) === "Pending" && (
                                                    <button type="button" onClick={() => revokeInvitation(circle.id, invitation.id)} disabled={!!busyId}>REVOKE</button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {data.members.length > 0 && (
                                    <div className="community-circle-access-list">
                                        <strong>MEMBERS</strong>
                                        {data.members.map((member, index) => (
                                            <div className="community-circle-access-row" key={member.member_user_id}>
                                                <span>Member {index + 1} · joined {new Date(member.joined_at).toLocaleDateString()}</span>
                                                <button type="button" onClick={() => removeMember(circle.id, member.member_user_id)} disabled={!!busyId}>REMOVE</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {joinedCircles.length > 0 && (
                <div className="community-circle-access-joined">
                    <strong>CIRCLES YOU HAVE JOINED</strong>
                    {joinedCircles.map(circle => (
                        <div className="community-circle-access-row" key={circle.id}>
                            <span>{circle.name}</span>
                            <button type="button" onClick={async () => {
                                setBusyId(circle.id);
                                try {
                                    await PublicMultiverseCloud.leaveMyCircle(circle.id);
                                    setJoinedCircles(previous => previous.filter(item => item.id !== circle.id));
                                    window.dispatchEvent(new CustomEvent("blinkita-circle-membership-updated"));
                                    setNotice(`You have left “${circle.name}”.`);
                                } catch (error) {
                                    setNotice(error.message || "You could not leave this Circle.");
                                } finally { setBusyId(""); }
                            }} disabled={!!busyId}>LEAVE CIRCLE</button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
