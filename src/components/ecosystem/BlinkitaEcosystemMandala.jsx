import { useNavigate } from "react-router-dom";

import "./BlinkitaEcosystemMandala.css";
import ExpandableSection from "../shared/ExpandableSection";

const worlds = [
  { id: "method", name: "BLINKITA METHOD™", icon: "blinkita_method_the_way.png", description: "The principles and living method behind the ecosystem.", accent: "#e8a83e", category: "THE FOUNDATION" },
  { id: "os", name: "BLINKITA OS™", icon: "blinkita_os_the_system.png", description: "The architecture that brings every part into relationship.", accent: "#36a9b5", category: "THE SYSTEM" },
  { id: "creator", name: "CREATOR SPACE™", icon: "creator.png", description: "Your identity, vision, creative work and personal space.", accent: "#d77b9a", category: "YOUR SPACE" },
  { id: "world-builder", name: "WORLD BUILDER™", icon: "blinkita_the_world_builder.png", description: "Shape an idea into a world with its own purpose and structure.", accent: "#8c9c55", category: "CREATE A WORLD" },
  { id: "academy", name: "BLINKITA ACADEMY™", icon: "blinkita_academy_learn.png", description: "Explore knowledge, learning paths and meaningful experiences.", accent: "#e39b48", category: "LEARN & EXPLORE" },
  { id: "ai", name: "BLINKITA AI™", icon: "blinkita_ai_your_companion.png", description: "An intelligent companion designed to support your process.", accent: "#6e91c9", category: "INTELLIGENCE" },
  { id: "studio", name: "BLINKITA STUDIO™", icon: "blinkita_studio_create.png", description: "Bring ideas, content and creative projects into form.", accent: "#bd7ac1", category: "MAKE & CREATE" },
  { id: "living-worlds", name: "LIVING WORLDS™", icon: "blinkita_living_worlds_the_living_result.png", description: "Enter the worlds you create and let them grow over time.", accent: "#3b9c79", category: "YOUR WORLDS" },
  { id: "living-memory", name: "LIVING MEMORY™", icon: "blinkita_living_memory_remember_integrate.png", description: "Keep what matters, connect insights and build continuity.", accent: "#c18d58", category: "REMEMBER" },
  { id: "market", name: "MARKET™", icon: "blinkita_market_exchange_grow.png", description: "Discover offerings, exchange value and support growth.", accent: "#d17b55", category: "EXCHANGE & GROW" },
  { id: "timeline", name: "TIMELINE™", icon: "blinkita_timeline_journey_in_time.png", description: "See your journey, milestones and evolution through time.", accent: "#4c9fa7", category: "LIVING TIME" },
  { id: "library", name: "LIBRARY™", icon: "blinkita_library.png", description: "A home for resources, references and collected knowledge.", accent: "#8a82bd", category: "YOUR KNOWLEDGE" },
  { id: "community", name: "COMMUNITY™", icon: "blinkita_community_connect_belong.png", description: "Connect with people, creators and worlds that resonate.", accent: "#bd8d42", category: "CONNECT" }
];

export default function BlinkitaEcosystemMandala() {
  const navigate = useNavigate();

  return (
    <main className="ecosystem-mandala">
      <div className="ecosystem-portal-background" aria-hidden="true" />
      <div className="ecosystem-portal-atmosphere" aria-hidden="true" />

      <header className="ecosystem-heading">
        <span className="ecosystem-eyebrow">ONE LIVING DIGITAL ECOSYSTEM</span>
        <h1>Explore the BLINKITA worlds.</h1>
        <p>Every portal opens a different part of the experience. Choose where you want to begin.</p>
      </header>

      <div className="ecosystem-academy-entry">
        <span>NEW TO BLINKITA?</span>
        <strong>Begin with the free Academy foundation.</strong>
        <button type="button" onClick={() => navigate("/world/academy")}>START FREE LEARNING <span aria-hidden="true">↗</span></button>
      </div>

      <ExpandableSection
        className="ecosystem-portals-disclosure"
        eyebrow="13 PORTALS · ONE ECOSYSTEM"
        title="Choose the world you want to enter"
        description="Each portal opens a different part of BLINKITA. Your next step begins with the space that calls for your attention."
      >
        <section className="ecosystem-world-grid" aria-label="BLINKITA portals">
          {worlds.map((world, index) => (
            <button
              type="button"
              key={world.id}
              className="ecosystem-world-card"
              style={{ "--portal-accent": world.accent, "--portal-index": index }}
              onClick={() => navigate(`/world/${world.id}`)}
              aria-label={`Enter ${world.name}`}
            >
              <span className="ecosystem-card-topline">
                <span className="ecosystem-card-category">{world.category}</span>
                <span className="ecosystem-card-number">{String(index + 1).padStart(2, "0")}</span>
              </span>
              <span className="ecosystem-card-name">{world.name}</span>
              <span className="ecosystem-card-description">{world.description}</span>
              <span className="ecosystem-card-enter">ENTER WORLD <span aria-hidden="true">↗</span></span>
            </button>
          ))}
        </section>
      </ExpandableSection>

      <footer className="ecosystem-footer">
        <span className="ecosystem-footer-mark">✺</span>
        <span>BLINKITA™ · CREATE. EXPLORE. REMEMBER. EVOLVE.</span>
      </footer>
    </main>
  );
}
