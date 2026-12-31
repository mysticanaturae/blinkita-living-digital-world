import { useNavigate } from "react-router-dom";
import { WorldLifecycle } from "../../core/world/WorldLifecycle";
import { getWorldState } from "../../core/state/WorldState";
import ExpandableSection from "../shared/ExpandableSection";

export default function WorldLifecycleDashboard() {
  const navigate = useNavigate();
  const world = getWorldState() || {};
  const stages = Object.values(WorldLifecycle.stages).sort((a, b) => a.order - b.order);
  const currentIndex = stages.findIndex(stage => stage.id === world.status);

  return (
    <section className="living-page world-lifecycle-dashboard blinkita-premium-page">
      <header className="living-header">
        <span className="living-disclosure-eyebrow">BLINKITA · EVOLUTION</span>
        <h1>Your world is evolving.</h1>
        <p>Every living world moves through its own stages of becoming. Explore the path and notice where you are now.</p>
      </header>

      <div className="living-lifecycle-current living-card">
        <span>CURRENT STAGE</span>
        <h2>{stages[currentIndex]?.title || world.status || "Beginning"}</h2>
        <p>{stages[currentIndex]?.description || "Your world is taking its first shape."}</p>
        <div className="living-lifecycle-progress" aria-label={`Stage ${currentIndex + 1} of ${stages.length}`}>
          <span style={{ width: `${currentIndex >= 0 ? ((currentIndex + 1) / stages.length) * 100 : 0}%` }} />
        </div>
        <small>{currentIndex >= 0 ? `Stage ${currentIndex + 1} of ${stages.length}` : "Your first stage is waiting to be recorded."}</small>
      </div>

      <ExpandableSection eyebrow="THE EVOLUTION PATH" title="Explore the five stages" description="Open each stage to understand the movement from first possibility to lasting legacy." className="living-lifecycle-disclosure">
        <div className="living-lifecycle-stages">
          {stages.map(stage => (
            <article key={stage.id} className={`living-lifecycle-stage ${stage.id === world.status ? "is-current" : ""}`}>
              <span className="living-lifecycle-stage-number">{String(stage.order).padStart(2, "0")}</span>
              <div>
                <h3>{stage.title}</h3>
                <p>{stage.description}</p>
              </div>
              {stage.id === world.status && <span className="living-lifecycle-current-label">CURRENT</span>}
            </article>
          ))}
        </div>
      </ExpandableSection>

      <ExpandableSection eyebrow="YOUR WORLD · RIGHT NOW" title="Current state" description="A closer look at the evolution markers currently stored in your world.">
        <p><strong>Status:</strong> {world.status || "Beginning"}</p>
        <p><strong>Evolution level:</strong> {world.evolution?.level ?? 1}</p>
        <p><strong>Milestones:</strong> {world.evolution?.milestones?.length || 0}</p>
        <button type="button" className="living-button" onClick={() => navigate("/world-dashboard")}>RETURN TO WORLD DASHBOARD →</button>
      </ExpandableSection>
    </section>
  );
}
