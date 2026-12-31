import React from "react";
import "./BlinkitaLibrary.css";
import ExpandableSection from "../shared/ExpandableSection";

const libraryPaths = [
    {
        id: "explore",
        icon: "✦",
        title: "EXPLORE",
        description:
            "Enter the living field of knowledge and discover what is waiting for you."
    },
    {
        id: "method",
        icon: "∞",
        title: "BLINKITA METHOD™",
        description:
            "Explore the principles, frameworks and evolving knowledge of the Blinkita Method™."
    },
    {
        id: "cards",
        icon: "◇",
        title: "LIVING CARDS™",
        description:
            "Explore the Living Card system, its meanings, categories and connections."
    },
    {
        id: "worlds",
        icon: "◌",
        title: "LIVING WORLDS™",
        description:
            "Discover knowledge emerging from the worlds created by World Builders."
    },
    {
        id: "time",
        icon: "◷",
        title: "TIME & TZOLK'IN",
        description:
            "Explore living time, cycles, Tzolk'in and the intelligence of the day."
    },
    {
        id: "creations",
        icon: "✧",
        title: "CREATIONS",
        description:
            "Discover books, writings, guides, works and other creations entering the living world."
    }
];

export default function BlinkitaLibrary() {
    return (
        <main className="blinkita-library">

            <section className="library-header">

                <div className="library-kicker">
                    BLINKITA LIBRARY™
                </div>

                <h1>
                    A LIVING LIBRARY
                </h1>
                <p>
                    A place to revisit knowledge, explore connected ideas and discover the creations emerging across the Blinkita ecosystem.
                </p>



            </section>


            <ExpandableSection
                className="library-paths-disclosure"
                eyebrow="YOUR LIVING KNOWLEDGE"
                title="Choose what you want to explore"
                description="Enter the field of knowledge, creations, ideas, systems and possibilities."
            >
            <section
                className="library-paths"
                aria-label="Blinkita Library paths"
            >

                {libraryPaths.map((path) => (

                    <details
                        key={path.id}
                        className="library-path-card"
                    >
                        <summary className="library-path-summary">
                            <span
                                className="library-path-icon"
                                aria-hidden="true"
                            >
                                {path.icon}
                            </span>
                            <span className="library-path-title">
                                {path.title}
                            </span>
                            <span className="library-path-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="library-path-description">
                            {path.description}
                        </div>
                    </details>

                ))}

            </section>
            </ExpandableSection>


            <ExpandableSection
                className="library-principle-disclosure"
                eyebrow="THE BLINKITA LIBRARY PRINCIPLE"
                title="Knowledge is something we keep alive."
                description="The library is a living field, not a static storehouse."
            >

                <p className="library-principle-copy">
                    Knowledge is not something we simply store. We keep it alive
                    by revisiting it, connecting it and allowing it to evolve.
                </p>

            </ExpandableSection>

        </main>
    );
}
