import React from "react";
import "./BlinkitaCommunity.css";
import ExpandableSection from "../shared/ExpandableSection";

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
    return (
        <main className="blinkita-community">

            <section className="community-header">

                <div className="community-kicker">
                    BLINKITA COMMUNITY™
                </div>

                <h1>
                    A LIVING COMMUNITY
                </h1>
                <p>
                    Explore how people, relationships and shared creations can form a connected living ecosystem.
                </p>



            </section>

            <ExpandableSection
                className="community-paths-disclosure"
                eyebrow="YOUR LIVING CONNECTIONS"
                title="Explore the ways we connect"
                description="Discover people, relationships, creators and shared worlds that are becoming together."
            >
            <section
                className="community-paths"
                aria-label="Blinkita Community paths"
            >

                {communityPaths.map((path) => (

                    <article
                        key={path.id}
                        className="community-path-card"
                    >

                        <span
                            className="community-path-icon"
                            aria-hidden="true"
                        >
                            {path.icon}
                        </span>

                        <span className="community-path-title">
                            {path.title}
                        </span>

                        <span className="community-path-description">
                            {path.description}
                        </span>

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
