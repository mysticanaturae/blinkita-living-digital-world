import { useNavigate } from "react-router-dom";
import { getWorldState } from "../../core/state/WorldState";
import ExpandableSection from "../shared/ExpandableSection";

export default function WorldDashboard() {
  const navigate = useNavigate();
  const world = getWorldState() || {};
  const activeWorld = world.livingWorld || {};
  const identity = activeWorld.identity || {};
  const insightCount = world.intelligence?.insights?.length || 0;
  const milestoneCount = world.journey?.milestones?.length || 0;
  const memoryCount = world.memory?.events?.length || 0;

  return (
    <section className="living-page world-dashboard blinkita-premium-page">
      <header className="living-header">
        <span className="living-disclosure-eyebrow">BLINKITA · YOUR DIGITAL WORLD</span>
        <h1>{identity.name || "My Living World"}</h1>
        <p>{identity.essence || "A living space for the ideas, memories and creations that matter."}</p>
        <button type="button" className="living-button" onClick={() => navigate("/world/living-worlds")}>
          EXPLORE LIVING WORLDS →
        </button>
      </header>

      <div className="living-dashboard-stats">
        <div className="living-card"><span>WORLD STATUS</span><strong>{world.status || "Beginning"}</strong></div>
        <div className="living-card"><span>CREATOR JOURNEY</span><strong>{world.journey?.stage || "Beginning"}</strong></div>
        <div className="living-card"><span>SAVED MEMORIES</span><strong>{memoryCount}</strong></div>
      </div>

      <div className="living-dashboard-sections">
        <ExpandableSection eyebrow="01 · YOUR WORLD" title="Current world" description="The living space you are shaping right now.">
          <p><strong>Current portal:</strong> {world.currentPortal || "Not selected"}</p>
          <p><strong>Progress:</strong> {Number(world.progress) || 0}%</p>
          <p><strong>World identity:</strong> {identity.name || "Not yet named"}</p>
          <button type="button" className="living-button" onClick={() => navigate("/world/living-worlds")}>VIEW YOUR WORLDS →</button>
        </ExpandableSection>

        <ExpandableSection eyebrow="02 · INTELLIGENCE" title="World intelligence" description="A snapshot of the insights gathered in your world.">
          <p><strong>Awareness level:</strong> {world.intelligence?.level ?? 0}</p>
          <p><strong>Recorded insights:</strong> {insightCount}</p>
          <button type="button" className="living-button" onClick={() => navigate("/world/ai")}>EXPLORE LIVING INTELLIGENCE →</button>
        </ExpandableSection>

        <ExpandableSection eyebrow="03 · YOUR JOURNEY" title="Milestones and evolution" description="Notice the stages and milestones that shape your journey.">
          <p><strong>Current stage:</strong> {world.journey?.stage || "Beginning"}</p>
          <p><strong>Milestones:</strong> {milestoneCount}</p>
          <button type="button" className="living-button" onClick={() => navigate("/lifecycle")}>VIEW WORLD EVOLUTION →</button>
        </ExpandableSection>

        <ExpandableSection eyebrow="04 · MEMORY" title="Living memory" description="Your saved events and reflections remain part of the world.">
          <p><strong>Saved memories:</strong> {memoryCount}</p>
          <p><strong>Decisions recorded:</strong> {world.governance?.decisions || 0}</p>
          <button type="button" className="living-button" onClick={() => navigate("/world/living-memory")}>OPEN LIVING MEMORY →</button>
        </ExpandableSection>
      </div>
    </section>
  );
}
