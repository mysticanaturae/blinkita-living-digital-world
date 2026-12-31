import React from "react";
import "./BlinkitaAcademy.css";
import ExpandableSection from "../shared/ExpandableSection";

const academyPaths = [
  {
    id: "idea",
    icon: "💡",
    title: "I HAVE AN IDEA",
    description: "Turn a feeling, thought or spark into a clear idea."
  },
  {
    id: "write",
    icon: "✍️",
    title: "I WANT TO WRITE",
    description: "Learn how ideas become books, stories, articles and words."
  },
  {
    id: "visual",
    icon: "🎨",
    title: "I WANT TO CREATE VISUALLY",
    description: "Learn how ideas become images, identities and visual worlds."
  },
  {
    id: "video",
    icon: "🎬",
    title: "I WANT TO MAKE VIDEO",
    description: "Learn how ideas become moving stories and experiences."
  },
  {
    id: "build",
    icon: "🌐",
    title: "I WANT TO BUILD",
    description: "Learn how an idea becomes a digital world, website or application."
  },
  {
    id: "publish",
    icon: "🚀",
    title: "I AM READY TO SHARE",
    description: "Learn how to prepare, publish and bring your creation into the world."
  }
];

export default function BlinkitaAcademy() {
  return (
    <main className="blinkita-academy">
      <section className="academy-header">
        <div className="academy-kicker">
          BLINKITA ACADEMY™
        </div>

        <h1>LEARN BY CREATING</h1>
        <p>Start with the world you want to bring into existence. Discover the knowledge and skills that can help you shape it.</p>

      </section>

      <ExpandableSection
        className="academy-paths-disclosure"
        eyebrow="YOUR LEARNING PATH"
        title="Choose what you want to learn"
        description="Choose the direction that matches the idea or skill you want to explore."
      >
        <section
          className="academy-paths"
          aria-label="Blinkita Academy learning paths"
        >
          {academyPaths.map((path) => (
            <details
              key={path.id}
              className="academy-path-card"
            >
              <summary className="academy-path-summary">
                <span className="academy-path-icon" aria-hidden="true">
                  {path.icon}
                </span>
                <span className="academy-path-title">
                  {path.title}
                </span>
                <span className="academy-path-toggle" aria-hidden="true">+</span>
              </summary>
              <div className="academy-path-description">
                {path.description}
              </div>
            </details>
          ))}
        </section>
      </ExpandableSection>

      <ExpandableSection
        className="academy-principle-disclosure"
        eyebrow="THE BLINKITA PRINCIPLE"
        title="Learn what you are trying to create."
        description="The right tools become part of the journey."
      >
        <p className="academy-principle-copy">
          You do not need to learn every tool first. Begin with the creation
          you want to bring into the world, then learn what helps you make it real.
        </p>
      </ExpandableSection>
    </main>
  );
}
