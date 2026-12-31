import { useNavigate } from "react-router-dom";
import { getWorldState } from "../../core/state/WorldState";
import { getTzolkinIdentity } from "../../core/tzolkin/TzolkinState";
import ExpandableSection from "../shared/ExpandableSection";

export default function WorldResume() {
  const navigate = useNavigate();
  const world = getWorldState() || {};
  const tzolkin = getTzolkinIdentity() || {};
  const memories = world.memory?.events || [];
  const lastMemory = memories.length ? memories[memories.length - 1] : null;
  const memoryCount = memories.length;
  const portalCount = world.visitedPortals?.length || 0;
  const timelineCount = world.timeline?.length || 0;
  const lastMemoryText = lastMemory?.message || lastMemory?.content || lastMemory?.title || "Your journey is just beginning.";

  return (
    <section className="living-page world-resume blinkita-premium-page">
      <header className="living-header">
        <span className="living-disclosure-eyebrow">YOUR WORLD · YOUR CONTINUITY</span>
        <h1>Welcome back, World Builder.</h1>
        <p>Your ideas, memories and living time are here when you return.</p>
        <button type="button" className="living-button" onClick={() => navigate("/creator")}>CONTINUE CREATING →</button>
      </header>

      <div className="living-dashboard-stats">
        <div className="living-card"><span>SAVED MEMORIES</span><strong>{memoryCount}</strong></div>
        <div className="living-card"><span>TIMELINE EVENTS</span><strong>{timelineCount}</strong></div>
        <div className="living-card"><span>PORTALS VISITED</span><strong>{portalCount}</strong></div>
      </div>

      <div className="living-dashboard-sections">
        <ExpandableSection eyebrow="01 · ORIGIN" title="World origin" description="The starting point and identity of your living world.">
          <p><strong>Created:</strong> {world.createdAt ? new Date(world.createdAt).toLocaleString() : "Not recorded"}</p>
          <p><strong>World seed:</strong> {world.id || "Not assigned"}</p>
          <p><strong>Evolution:</strong> {world.status || "Beginning"}</p>
        </ExpandableSection>

        <ExpandableSection eyebrow="02 · LIVING TIME" title="Your time signature" description="Your personal Tzolk'in identity and its recorded calculation.">
          {tzolkin.calculated ? (
            <>
              <p><strong>KIN {tzolkin.kin}</strong></p>
              <p>{tzolkin.signature || "Your personal Tzolk'in signature."}</p>
              <small>Calculated: {tzolkin.calculatedAt ? new Date(tzolkin.calculatedAt).toLocaleDateString() : "Date not recorded"}</small>
            </>
          ) : (
            <>
              <p>Your Tzolk'in identity has not been calculated yet.</p>
              <button type="button" className="living-button" onClick={() => navigate("/creator")}>CALCULATE MY TIME CODE →</button>
            </>
          )}
        </ExpandableSection>

        <ExpandableSection eyebrow="03 · CREATOR JOURNEY" title="Your journey" description="A record of the path you have already travelled.">
          <p><strong>Current world:</strong> {world.status || "Beginning"}</p>
          <p><strong>Current portal:</strong> {world.currentPortal || "Not selected"}</p>
          <p><strong>Journey stage:</strong> {world.journey?.stage || "Beginning"}</p>
          <p><strong>Milestones:</strong> {world.journey?.milestones?.length || 0}</p>
        </ExpandableSection>

        <ExpandableSection eyebrow="04 · LAST SAVED MOMENT" title="Your latest memory" description="A small doorway back to the last moment recorded in your world.">
          <p>{lastMemoryText}</p>
          {lastMemory?.timestamp && <small>{lastMemory.timestamp}</small>}
          <button type="button" className="living-button" onClick={() => navigate("/world/living-memory")}>OPEN LIVING MEMORY →</button>
        </ExpandableSection>
      </div>
    </section>
  );
}
