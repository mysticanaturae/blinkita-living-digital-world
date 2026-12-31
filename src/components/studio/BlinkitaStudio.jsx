import React from "react";
import "./BlinkitaStudio.css";
import ExpandableSection from "../shared/ExpandableSection";

const studioActions = [
  {
    id: "write",
    icon: "✍️",
    title: "WORDS",
    description: "Develop books, stories, articles, posts and scripts."
  },
  {
    id: "pics",
    icon: "🖼️",
    title: "VISUALS",
    description: "Shape images, visual identities, covers and artwork."
  },
  {
    id: "video",
    icon: "🎬",
    title: "VIDEO",
    description: "Plan videos, reels, stories and moving experiences."
  },
  {
    id: "tools",
    icon: "🛠️",
    title: "CREATIVE TOOLS",
    description: "Explore the tools that can support your creative process."
  }
];

export default function BlinkitaStudio() {
  return (
    <main className="blinkita-studio">
      <section className="studio-header">
        <div className="studio-kicker">BLINKITA STUDIO™ · YOUR CREATIVE SPACE</div>

        <h1>YOUR CREATIVE STUDIO</h1>
        <p>Give your ideas a place to take shape through words, visuals, video and creative tools.</p>

      </section>

      <ExpandableSection
        className="studio-actions-disclosure"
        eyebrow="FOUR CREATIVE DIRECTIONS"
        title="Choose a creative direction"
        description="A place for turning ideas into living creations. Choose the creative direction you want to explore."
      >
        <section className="studio-actions" aria-label="Studio creative spaces">
          {studioActions.map((action) => (
            <article
              key={action.id}
              className="studio-action-card"
            >
              <span className="studio-action-icon" aria-hidden="true">
                {action.icon}
              </span>

              <span className="studio-action-title">
                {action.title}
              </span>

              <span className="studio-action-description">
                {action.description}
              </span>
            </article>
          ))}
        </section>
      </ExpandableSection>
    </main>
  );
}
