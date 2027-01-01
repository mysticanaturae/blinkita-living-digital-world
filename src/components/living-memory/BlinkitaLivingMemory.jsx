import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getWorldState } from "../../core/state/WorldState";
import { buildLivingMemoryLayers } from "../../core/memory/LivingMemoryViewModel";
import { buildDailyAttention } from "../../core/memory/DailyAttention";
import { StudioProjects } from "../../core/studio/StudioProjects";
import "./BlinkitaLivingMemory.css";
import ExpandableSection from "../shared/ExpandableSection";

function formatDate(value) {
  if (!value) return "Date not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not recorded" : date.toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

export default function BlinkitaLivingMemory() {
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState(() => getWorldState() || {});
  const [projects, setProjects] = useState(() => StudioProjects.list());
  const [activeLayerId, setActiveLayerId] = useState("world");
  const [refreshCount, setRefreshCount] = useState(0);
  const layers = useMemo(() => buildLivingMemoryLayers(snapshot), [snapshot]);
  const daily = useMemo(() => buildDailyAttention({ projects }), [projects, refreshCount]);
  const activeLayer = layers.find(layer => layer.id === activeLayerId) || layers[0];
  const memoryEvents = Array.isArray(snapshot.memory?.events) ? snapshot.memory.events : [];
  const refreshMemory = () => {
    setSnapshot({ ...(getWorldState() || {}) });
    setProjects(StudioProjects.list());
    setRefreshCount(value => value + 1);
  };

  return (
    <main className="blinkita-living-memory">
      <section className="living-memory-header">
        <div className="living-memory-kicker">BLINKITA LIVING MEMORY™</div>
        <h1>A WORLD THAT REMEMBERS</h1>
        <p>Memory is not only a record of what happened. It helps you recognize what deserves attention next.</p>
      </section>

      <section className="daily-attention-panel" aria-labelledby="daily-attention-title">
        <div className="daily-attention-kicker">YOUR DAILY CREATIVE COMPASS · {daily.date}</div>
        <div className="daily-attention-heading">
          <div className="daily-attention-symbol" aria-hidden="true">{daily.sign?.symbol || "◌"}</div>
          <div>
            <h2 id="daily-attention-title">{daily.signature}</h2>
            <p>{daily.sign?.meaning || "Tzolk'in day sign"} · Kin {daily.kin}</p>
          </div>
        </div>
        <div className="daily-attention-tone">
          <span>DAY NUMBER {daily.toneNumber}</span>
          <strong>{daily.guidance.label}</strong>
        </div>
        <p className="daily-attention-focus">{daily.guidance.focus}</p>
        <div className="daily-attention-projects">
          <div className="daily-attention-projects-heading">
            <h3>PROJECTS THAT MAY DESERVE YOUR ATTENTION</h3>
            <span>{daily.recommendations.length} of up to 3</span>
          </div>
          {daily.recommendations.length ? daily.recommendations.map(({ project, reason }) => (
            <article className="daily-attention-project" key={project.id}>
              <div>
                <span className="daily-project-stage">{String(project.stage || "idea").toUpperCase()}</span>
                <h4>{project.title || "Untitled project"}</h4>
                <p>{reason}</p>
              </div>
              <button type="button" onClick={() => navigate("/world/studio")}>OPEN STUDIO ↗</button>
            </article>
          )) : (
            <div className="daily-attention-empty">
              <strong>No Studio projects are ready to recommend yet.</strong>
              <p>Create or import a project in Studio and Living Memory can begin connecting your creative work with the rhythm of the day.</p>
              <button type="button" onClick={() => navigate("/world/studio")}>CREATE A PROJECT ↗</button>
            </div>
          )}
        </div>
        <p className="daily-attention-note">A reflective planning prompt, not a prediction or instruction. Your judgement always comes first.</p>
      </section>

      <ExpandableSection className="living-memory-context-disclosure" eyebrow="YOUR MEMORY CONTEXT" title="What your world remembers" description="Living Memory gathers records the system has actually saved.">
        <div className="living-memory-context">
          <div className="living-memory-context-item"><span>CREATOR</span><strong>{snapshot.creator?.identity?.name || "Creator workspace"}</strong></div>
          <div className="living-memory-context-item"><span>ACTIVE WORLD</span><strong>{snapshot.livingWorld?.identity?.name || snapshot.livingWorld?.name || "No active Living World"}</strong></div>
          <div className="living-memory-context-item"><span>WORLD RECORDS</span><strong>{memoryEvents.length}</strong></div>
          <div className="living-memory-context-item"><span>STUDIO PROJECTS</span><strong>{projects.length}</strong></div>
          <button type="button" className="living-memory-refresh" onClick={refreshMemory}>↻ Refresh memory</button>
        </div>
      </ExpandableSection>

      <ExpandableSection className="living-memory-layers-disclosure" eyebrow="YOUR LIVING MEMORY" title="Explore memory layers" description="Choose a layer to see the records held within it.">
        <section className="living-memory-layers" aria-label="Living Memory layers">
          {layers.map(layer => (
            <button key={layer.id} type="button" className={activeLayerId === layer.id ? "living-memory-card is-active" : "living-memory-card"} aria-pressed={activeLayerId === layer.id} onClick={() => setActiveLayerId(layer.id)}>
              <span className="living-memory-icon" aria-hidden="true">{layer.icon}</span>
              <span className="living-memory-title">{layer.title}</span>
              <span className="living-memory-description">{layer.description}</span>
              <span className="living-memory-count">{layer.items.length} {layer.items.length === 1 ? "record" : "records"}</span>
            </button>
          ))}
        </section>
      </ExpandableSection>

      {activeLayer && <ExpandableSection className="living-memory-detail-disclosure" eyebrow="SELECTED MEMORY LAYER" title={activeLayer.title} description={`${activeLayer.items.length} saved records in this layer.`}>
        <section className="living-memory-detail">
          {activeLayer.items.length ? activeLayer.items.map((item, index) => (
            <article className="living-memory-entry" key={item.id || `${activeLayer.id}-${index}`}>
              <div className="living-memory-entry-heading"><h3>{item.title}</h3><time>{formatDate(item.createdAt)}</time></div>
              <p>{item.message}</p>
              <div className="living-memory-entry-meta">{item.type && <span>{item.type}</span>}{item.source && <span>{item.source}</span>}</div>
            </article>
          )) : <div className="living-memory-empty"><h3>No records in this layer yet</h3><p>As you create, explore and evolve your Living World, real records can appear here. Nothing is generated just to fill the space.</p></div>}
        </section>
      </ExpandableSection>}
    </main>
  );
}
