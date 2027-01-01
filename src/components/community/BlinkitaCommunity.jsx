import React from "react";
import "./BlinkitaCommunity.css";
import ExpandableSection from "../shared/ExpandableSection";
import { getWorldState } from "../../core/state/WorldState.js";
import { Circles } from "../../ecosystem/Circles.js";

const communityPaths = [
    {
        id: "people",
        icon: "◉",
        title: "PEOPLE",
        description:
            "Discover the people who are part of the Living World and the relationships forming between them."
    },
    {
        id: "connections",
        icon: "∞",
        title: "CONNECTIONS",
        description:
            "Explore meaningful connections between people, creations, ideas and Living Worlds."
    },
    {
        id: "world-builders",
        icon: "✦",
        title: "WORLD BUILDERS",
        description:
            "Meet the creators who are bringing new Living Worlds into existence."
    },
    {
        id: "shared-worlds",
        icon: "◌",
        title: "SHARED WORLDS",
        description:
            "Discover Living Worlds that are growing through collaboration and shared creation."
    },
    {
        id: "belonging",
        icon: "◇",
        title: "BELONGING",
        description:
            "Find the places, people and worlds where your presence can become part of something larger."
    },
    {
        id: "contribution",
        icon: "✧",
        title: "CONTRIBUTION",
        description:
            "Explore how your ideas, presence and creations can contribute to the Living World."
    }
];

export default function BlinkitaCommunity() {
    const [circles, setCircles] = React.useState(() => Circles.list());
    const [name, setName] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [visibility, setVisibility] = React.useState("private");
    const [notice, setNotice] = React.useState("");

    function refreshCircles() {
        setCircles(Circles.list());
    }

    function createCircle(event) {
        event.preventDefault();
        const creator = getWorldState()?.creator;
        if (!creator?.id) {
            setNotice("Your Creator profile is not ready yet. Complete the initial setup before creating a Circle.");
            return;
        }

        const result = Circles.create({
            name,
            description,
            visibility,
            owner: {
                id: creator.id,
                name: creator.identity?.name || "Creator"
            }
        });

        if (!result.ok) {
            setNotice(
                result.reason === "storage-unavailable"
                    ? "This browser could not save the Circle. Check your local storage settings and try again."
                    : "Add a Circle name before saving."
            );
            return;
        }

        setName("");
        setDescription("");
        setVisibility("private");
        setNotice("Your Circle has been created in this browser.");
        refreshCircles();
    }

    function archiveCircle(circleId) {
        const creatorId = getWorldState()?.creator?.id;
        const result = Circles.archive(circleId, creatorId);
        setNotice(result.ok ? "The Circle has been archived." : "Only the Circle owner can archive it.");
        refreshCircles();
    }

    return (
        <main className="blinkita-community">
            <section className="community-header">
                <div className="community-kicker">BLINKITA COMMUNITY™</div>
                <h1>A LIVING COMMUNITY</h1>
                <p>
                    Explore how people, relationships and shared creations can form a connected living ecosystem.
                </p>
            </section>

            <ExpandableSection
                className="community-circles-disclosure"
                eyebrow="YOUR CIRCLES"
                title="Create a space for connection"
                description="Bring people together around a shared interest, intention or creative journey."
                defaultOpen
            >
                <section className="community-circles">
                    <form className="community-circle-form" onSubmit={createCircle}>
                        <div className="community-circle-form-heading">
                            <span className="community-circle-symbol" aria-hidden="true">◎</span>
                            <div>
                                <h2>CREATE A CIRCLE</h2>
                                <p>Start with a name and choose how visible this Circle should be.</p>
                            </div>
                        </div>

                        <label>
                            CIRCLE NAME
                            <input
                                value={name}
                                onChange={event => setName(event.target.value)}
                                placeholder="For example, Conscious Creators"
                                maxLength={80}
                                required
                            />
                        </label>

                        <label>
                            WHAT BRINGS THIS CIRCLE TOGETHER? <span>OPTIONAL</span>
                            <textarea
                                value={description}
                                onChange={event => setDescription(event.target.value)}
                                placeholder="Describe its shared interest or intention."
                                rows={3}
                                maxLength={500}
                            />
                        </label>

                        <label>
                            VISIBILITY
                            <select value={visibility} onChange={event => setVisibility(event.target.value)}>
                                <option value="private">Private · only the owner for now</option>
                                <option value="invite-only">Invite-only · invitation access planned</option>
                                <option value="discoverable">Discoverable · public discovery planned</option>
                            </select>
                        </label>

                        <button type="submit" className="community-circle-submit">CREATE MY CIRCLE</button>
                        {notice && <p className="community-circle-notice" role="status">{notice}</p>}
                    </form>

                    <div className="community-circle-list">
                        <div className="community-circle-list-heading">
                            <div>
                                <span className="community-circle-eyebrow">YOUR SPACE</span>
                                <h2>YOUR CIRCLES</h2>
                            </div>
                            <span className="community-circle-count">{circles.length}</span>
                        </div>

                        {circles.length ? (
                            <div className="community-circle-items">
                                {circles.map(circle => (
                                    <article className="community-circle-item" key={circle.id}>
                                        <div className="community-circle-item-top">
                                            <span className="community-circle-symbol" aria-hidden="true">◎</span>
                                            <span className="community-circle-visibility">{circle.visibility.replace("-", " ")}</span>
                                        </div>
                                        <h3>{circle.name}</h3>
                                        {circle.description && <p>{circle.description}</p>}
                                        <div className="community-circle-meta">
                                            <span>{circle.members.length} {circle.members.length === 1 ? "member" : "members"}</span>
                                            <span>{circle.status}</span>
                                        </div>
                                        <button type="button" className="community-circle-archive" onClick={() => archiveCircle(circle.id)}>
                                            ARCHIVE CIRCLE
                                        </button>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="community-circle-empty">
                                <span aria-hidden="true">◌</span>
                                <h3>Your first Circle starts here.</h3>
                                <p>Create a space for a group, shared interest or creative collaboration.</p>
                            </div>
                        )}
                    </div>

                    <p className="community-circle-foundation-note">
                        <strong>Current foundation:</strong> Circles are saved locally in this browser. Invitations,
                        cross-account membership, shared Market listings and community discovery will be connected
                        when the platform backend is ready. Private Market drafts are never shared.
                    </p>
                </section>
            </ExpandableSection>

            <ExpandableSection
                className="community-paths-disclosure"
                eyebrow="YOUR LIVING CONNECTIONS"
                title="Explore the ways we connect"
                description="Discover people, relationships, creators and shared worlds that are becoming together."
            >
                <section className="community-paths" aria-label="Blinkita Community paths">
                    {communityPaths.map(path => (
                        <article key={path.id} className="community-path-card">
                            <span className="community-path-icon" aria-hidden="true">{path.icon}</span>
                            <span className="community-path-title">{path.title}</span>
                            <span className="community-path-description">{path.description}</span>
                        </article>
                    ))}
                </section>
            </ExpandableSection>

            <ExpandableSection
                className="community-principle-disclosure"
                eyebrow="THE BLINKITA COMMUNITY PRINCIPLE"
                title="Community is a living field we create together."
                description="Belonging grows through presence, relationship and contribution."
            >
                <p className="community-principle-copy">
                    Community is not only a place we join. It takes shape through
                    the relationships, ideas and creations we bring into connection.
                </p>
            </ExpandableSection>
        </main>
    );
}
