import { useNavigate } from "react-router-dom";
import "./BlinkitaEcosystemMandala.css";

const worlds = [
  { id: "method", name: "BLINKITA METHOD™", subtitle: "The way", icon: "blinkita_method_the_way.png" },
  { id: "os", name: "BLINKITA OS™", subtitle: "The living system", icon: "blinkita_os_the_system.png" },
  { id: "creator", name: "CREATOR SPACE™", subtitle: "Your space to create", icon: "creator.png" },
  { id: "world-builder", name: "WORLD BUILDER™", subtitle: "Give your vision a world", icon: "blinkita_the_world_builder.png" },
  { id: "academy", name: "BLINKITA ACADEMY™", subtitle: "Learn and expand", icon: "blinkita_academy_learn.png" },
  { id: "ai", name: "BLINKITA AI™", subtitle: "Your intelligent companion", icon: "blinkita_ai_your_companion.png" },
  { id: "studio", name: "BLINKITA STUDIO™", subtitle: "Create what comes next", icon: "blinkita_studio_create.png" },
  { id: "living-worlds", name: "LIVING WORLDS™", subtitle: "Worlds with a life of their own", icon: "blinkita_living_worlds_the_living_result.png" },
  { id: "living-memory", name: "LIVING MEMORY™", subtitle: "Remember and integrate", icon: "blinkita_living_memory_remember_integrate.png" },
  { id: "market", name: "MARKET™", subtitle: "Exchange and grow", icon: "blinkita_market_exchange_grow.png" },
  { id: "timeline", name: "TIMELINE™", subtitle: "Your journey through time", icon: "blinkita_timeline_journey_in_time.png" },
  { id: "library", name: "LIBRARY™", subtitle: "Knowledge that stays alive", icon: "blinkita_library.png" },
  { id: "community", name: "COMMUNITY™", subtitle: "Connect and belong", icon: "blinkita_community_connect_belong.png" }
];

export default function BlinkitaEcosystemMandala() {
  const navigate = useNavigate();

  return (
    <main className="ecosystem-mandala">
      <div className="ecosystem-portal-background" aria-hidden="true" />
      <div className="ecosystem-portal-atmosphere" aria-hidden="true" />

      <header className="ecosystem-heading">
        <img
          className="ecosystem-brand-mark"
          src="/portal/icons/master_brand_icons/blinkita-ecosystem-clean.png"
          alt=""
        />
        <div className="ecosystem-eyebrow">ONE LIVING DIGITAL ECOSYSTEM</div>
        <h1>ENTER YOUR WORLD.</h1>
        <p>Thirteen connected portals. One living ecosystem. Choose where your journey begins.</p>
      </header>

      <section className="ecosystem-world-grid" aria-label="Explore the BLINKITA portals">
        {worlds.map((world, index) => (
          <button
            type="button"
            key={world.id}
            className="ecosystem-world-card"
            style={{ "--portal-index": index }}
            onClick={() => navigate(`/world/${world.id}`)}
            aria-label={`Enter ${world.name}: ${world.subtitle}`}
          >
            <span className="ecosystem-card-art">
              <img
                src={`/portal/icons/master_brand_icons/${world.icon}`}
                alt=""
                loading="lazy"
              />
            </span>
            <span className="ecosystem-card-name">{world.name}</span>
            <span className="ecosystem-card-subtitle">{world.subtitle}</span>
            <span className="ecosystem-card-enter">EXPLORE <span aria-hidden="true">↗</span></span>
          </button>
        ))}
      </section>

      <footer className="ecosystem-footer">
        <span>BLINKITA™</span>
        <span>CREATE · EXPLORE · REMEMBER · EVOLVE</span>
      </footer>
    </main>
  );
}
