import React from "react";
import "./BlinkitaMarket.css";
import ExpandableSection from "../shared/ExpandableSection";

const marketPaths = [
  {
    id: "buy",
    icon: "✦",
    title: "I WANT TO BUY",
    description: "Discover creations, products, experiences and possibilities."
  },
  {
    id: "sell",
    icon: "◈",
    title: "I WANT TO SELL",
    description: "Bring something you have created into the world."
  },
  {
    id: "offer",
    icon: "✧",
    title: "I WANT TO OFFER",
    description: "Share your knowledge, skills, services or experiences."
  },
  {
    id: "discover",
    icon: "◌",
    title: "I WANT TO DISCOVER",
    description: "Explore what other creators are bringing into the living world."
  },
  {
    id: "support",
    icon: "♡",
    title: "I WANT TO SUPPORT",
    description: "Support a creation, creator, project or possibility you believe in."
  },
  {
    id: "value",
    icon: "∞",
    title: "I WANT TO CREATE VALUE",
    description: "Explore how your ideas can become meaningful value for others."
  }
];

export default function BlinkitaMarket() {
  return (
    <main className="blinkita-market">

      <section className="market-header">
        <div className="market-kicker">
          BLINKITA MARKET™
        </div>

        <h1>BRING YOUR CREATION INTO THE WORLD</h1>
        <p>Discover how ideas, offerings, services and meaningful exchanges can find their place in the Blinkita ecosystem.</p>

      </section>

      <ExpandableSection
        className="market-paths-disclosure"
        eyebrow="YOUR NEXT EXCHANGE"
        title="Choose how you want to take part"
        description="A place for creations, knowledge, experiences, services and meaningful exchange."
      >
        <section
          className="market-paths"
          aria-label="Blinkita Market paths"
        >
          {marketPaths.map((path) => (
            <article
              key={path.id}
              className="market-path-card"
            >
              <span
                className="market-path-icon"
                aria-hidden="true"
              >
                {path.icon}
              </span>

              <span className="market-path-title">
                {path.title}
              </span>

              <span className="market-path-description">
                {path.description}
              </span>
            </article>
          ))}
        </section>
      </ExpandableSection>

      <ExpandableSection
        className="market-principle-disclosure"
        eyebrow="THE BLINKITA MARKET PRINCIPLE"
        title="Value finds connection."
        description="A market is more than a place where things are exchanged."
      >
        <p className="market-principle-copy">
          It is a living place where creators, offerings and people meet
          through meaningful contribution and exchange.
        </p>
      </ExpandableSection>

    </main>
  );
}
