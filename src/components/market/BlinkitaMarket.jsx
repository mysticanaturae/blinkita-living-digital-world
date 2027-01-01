import React from "react";
import { useNavigate } from "react-router-dom";
import "./BlinkitaMarket.css";
import ExpandableSection from "../shared/ExpandableSection";

const marketPaths = [
  {
    id: "buy",
    icon: "✦",
    title: "I WANT TO EXPLORE CREATIONS",
    description: "Visit the Library to discover available reading editions and knowledge.",
    action: "EXPLORE THE LIBRARY",
    route: "/world/library",
    status: "LIBRARY"
  },
  {
    id: "sell",
    icon: "◈",
    title: "I WANT TO SHARE MY CREATION",
    description: "Develop a book, digital product, creative project or offering in Studio.",
    action: "OPEN STUDIO",
    route: "/world/studio",
    status: "CREATOR TOOLS"
  },
  {
    id: "offer",
    icon: "✧",
    title: "I WANT TO OFFER MY KNOWLEDGE",
    description: "Shape a learning resource, service concept or experience before presenting it.",
    action: "PREPARE AN OFFER",
    route: "/world/studio",
    status: "PREPARATION"
  },
  {
    id: "discover",
    icon: "◌",
    title: "I WANT TO DISCOVER LIVING WORLDS",
    description: "Explore the projects and connected worlds taking shape across the ecosystem.",
    action: "EXPLORE LIVING WORLDS",
    route: "/world/living-worlds",
    status: "DISCOVERY"
  },
  {
    id: "support",
    icon: "♡",
    title: "I WANT TO CONNECT & SUPPORT",
    description: "Meet the community and discover ways to participate and contribute.",
    action: "VISIT COMMUNITY",
    route: "/world/community",
    status: "COMMUNITY"
  },
  {
    id: "value",
    icon: "∞",
    title: "I WANT TO DEVELOP AN IDEA",
    description: "Learn how to shape an idea into something meaningful and ready to share.",
    action: "OPEN THE ACADEMY",
    route: "/world/academy",
    status: "LEARNING"
  }
];

export default function BlinkitaMarket() {
  const navigate = useNavigate();

  return (
    <main className="blinkita-market">
      <section className="market-header">
        <div className="market-kicker">BLINKITA MARKET™</div>
        <h1>BRING YOUR CREATION INTO THE WORLD</h1>
        <p>Discover creations, knowledge, experiences and meaningful ways to exchange value across the BLINKITA ecosystem.</p>
      </section>

      <section className="market-status-panel" aria-label="Market availability">
        <span className="market-status-label">THE MARKET IS TAKING SHAPE</span>
        <h2>Explore what is available today. Prepare what comes next.</h2>
        <p>The discovery and creator pathways are open. Public seller listings, checkout, payments and order management are still being developed. No purchase or sale is processed from this page yet.</p>
      </section>

      <ExpandableSection
        className="market-paths-disclosure"
        eyebrow="YOUR NEXT EXCHANGE"
        title="Choose how you want to take part"
        description="Each pathway takes you to a working space in the BLINKITA ecosystem."
        defaultOpen
      >
        <section className="market-paths" aria-label="Blinkita Market pathways">
          {marketPaths.map((path) => (
            <article key={path.id} className="market-path-card">
              <span className="market-path-icon" aria-hidden="true">{path.icon}</span>
              <span className="market-path-status">{path.status}</span>
              <h3 className="market-path-title">{path.title}</h3>
              <p className="market-path-description">{path.description}</p>
              <button type="button" className="market-path-action" onClick={() => navigate(path.route)}>
                {path.action} <span aria-hidden="true">↗</span>
              </button>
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
        <p className="market-principle-copy">It is a living place where creators, offerings and people meet through meaningful contribution and exchange. We are building the foundations carefully, so that discovery, trust and transactions can work together.</p>
      </ExpandableSection>
    </main>
  );
}
