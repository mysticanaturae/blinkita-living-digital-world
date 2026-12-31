import React, { useEffect, useMemo, useState } from "react";
import "./BlinkitaStudio.css";
import {
  STUDIO_CREATION_TYPES,
  STUDIO_STAGES,
  StudioProjects
} from "../../core/studio/StudioProjects";

const EMPTY_FORM = { title: "", type: "book", brief: "" };

export default function BlinkitaStudio() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showCreator, setShowCreator] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setProjects(StudioProjects.list());
  }, []);

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter(project =>
      [project.title, project.brief, project.type, project.stage]
        .some(value => String(value || "").toLowerCase().includes(query))
    );
  }, [projects, search]);

  function refreshProjects() {
    setProjects(StudioProjects.list());
  }

  function createProject(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    StudioProjects.create(form);
    refreshProjects();
    setForm(EMPTY_FORM);
    setShowCreator(false);
    setNotice("Your project has been saved in this browser.");
    window.setTimeout(() => setNotice(""), 4200);
  }

  function advanceProject(project) {
    const currentIndex = STUDIO_STAGES.findIndex(stage => stage.id === project.stage);
    const nextStage = STUDIO_STAGES[Math.min(currentIndex + 1, STUDIO_STAGES.length - 1)];
    if (!nextStage || nextStage.id === project.stage) return;
    StudioProjects.update(project.id, { stage: nextStage.id });
    refreshProjects();
  }

  function removeProject(project) {
    if (!window.confirm(`Delete “${project.title}” from this browser?`)) return;
    StudioProjects.remove(project.id);
    refreshProjects();
  }

  return (
    <main className="blinkita-studio">
      <section className="studio-header">
        <div className="studio-kicker">BLINKITA STUDIO™ · YOUR CREATIVE SPACE</div>
        <h1>CREATE ANYTHING.</h1>
        <p>Bring an idea. BLINKITA Studio gives it a place to grow, from the first thought to a creation ready to share with the world.</p>
      </section>

      <section className="studio-start-panel" aria-labelledby="studio-start-title">
        <div className="studio-start-copy">
          <span className="studio-section-eyebrow">YOUR NEXT CREATION STARTS HERE</span>
          <h2 id="studio-start-title">What would you like to bring to life?</h2>
          <p>You do not need to know the process yet. Start with what you have in mind. You can shape the details as your project grows.</p>
        </div>
        <button type="button" className="studio-primary-button" onClick={() => setShowCreator(value => !value)}>
          {showCreator ? "CLOSE PROJECT SETUP" : "＋ START A CREATION"}
        </button>
      </section>

      {showCreator && (
        <form className="studio-project-form" onSubmit={createProject}>
          <div className="studio-form-heading">
            <span className="studio-section-eyebrow">BEGIN WITH YOUR IDEA</span>
            <h2>Give your project a starting point.</h2>
            <p>This creates a saved project space. You can return to it and develop the idea over time.</p>
          </div>

          <label className="studio-field">
            <span>WHAT DO YOU WANT TO CREATE?</span>
            <input
              value={form.title}
              onChange={event => setForm(current => ({ ...current, title: event.target.value }))}
              placeholder="Give your creation a working title"
              maxLength={100}
              required
            />
          </label>

          <fieldset className="studio-type-fieldset">
            <legend>CHOOSE A CREATION TYPE</legend>
            <div className="studio-type-grid">
              {STUDIO_CREATION_TYPES.map(type => (
                <button
                  type="button"
                  key={type.id}
                  className={`studio-type-option ${form.type === type.id ? "is-selected" : ""}`}
                  onClick={() => setForm(current => ({ ...current, type: type.id }))}
                  aria-pressed={form.type === type.id}
                >
                  <span className="studio-type-icon" aria-hidden="true">{type.icon}</span>
                  <span className="studio-type-label">{type.label}</span>
                  <span className="studio-type-description">{type.description}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="studio-field">
            <span>TELL US A LITTLE ABOUT YOUR IDEA</span>
            <textarea
              value={form.brief}
              onChange={event => setForm(current => ({ ...current, brief: event.target.value }))}
              placeholder="What is it about? Who is it for? What would you love it to become? Start anywhere..."
              rows={4}
              maxLength={3000}
            />
          </label>

          <div className="studio-form-actions">
            <button type="button" className="studio-secondary-button" onClick={() => setShowCreator(false)}>CANCEL</button>
            <button type="submit" className="studio-primary-button">SAVE MY PROJECT <span>→</span></button>
          </div>
        </form>
      )}

      <section className="studio-process" aria-labelledby="studio-process-title">
        <div className="studio-section-heading">
          <span className="studio-section-eyebrow">A CLEAR PATH FROM IDEA TO IMPACT</span>
          <h2 id="studio-process-title">One creative journey.</h2>
        </div>
        <div className="studio-process-grid">
          {STUDIO_STAGES.map((stage, index) => (
            <div className="studio-process-step" key={stage.id}>
              <span className="studio-process-number">0{index + 1}</span>
              <strong>{stage.label}</strong>
              <p>{stage.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="studio-projects" aria-labelledby="studio-projects-title">
        <div className="studio-projects-heading">
          <div>
            <span className="studio-section-eyebrow">YOUR WORK · YOUR CONTINUING STORY</span>
            <h2 id="studio-projects-title">My creations</h2>
            <p>Your projects stay together here, ready for you to return and continue.</p>
          </div>
          <span className="studio-project-count">{projects.length} {projects.length === 1 ? "PROJECT" : "PROJECTS"}</span>
        </div>

        {notice && <p className="studio-save-notice" role="status">{notice}</p>}

        {projects.length > 0 && (
          <input
            className="studio-project-search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search your projects..."
            aria-label="Search your projects"
          />
        )}

        {visibleProjects.length > 0 ? (
          <div className="studio-project-list">
            {visibleProjects.map(project => {
              const stage = STUDIO_STAGES.find(item => item.id === project.stage) || STUDIO_STAGES[0];
              const type = STUDIO_CREATION_TYPES.find(item => item.id === project.type);
              const stageIndex = STUDIO_STAGES.findIndex(item => item.id === stage.id);
              return (
                <article className="studio-project-card" key={project.id}>
                  <div className="studio-project-card-top">
                    <span className="studio-project-type">{type?.icon || "✧"} {type?.label || "CREATION"}</span>
                    <span className="studio-project-stage">{stage.label}</span>
                  </div>
                  <h3>{project.title}</h3>
                  {project.brief && <p className="studio-project-brief">{project.brief}</p>}
                  <div className="studio-project-progress" aria-label={`Project stage: ${stage.label}`}>
                    {STUDIO_STAGES.map((item, index) => (
                      <span key={item.id} className={index <= stageIndex ? "is-complete" : ""} />
                    ))}
                  </div>
                  <div className="studio-project-card-bottom">
                    <small>Updated {new Date(project.updatedAt).toLocaleDateString()}</small>
                    <div className="studio-project-actions">
                      {stageIndex < STUDIO_STAGES.length - 1 && (
                        <button type="button" className="studio-text-button" onClick={() => advanceProject(project)}>
                          MOVE TO {STUDIO_STAGES[stageIndex + 1].label} →
                        </button>
                      )}
                      <button type="button" className="studio-delete-button" onClick={() => removeProject(project)}>DELETE</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="studio-empty-state">
            <span aria-hidden="true">✧</span>
            <h3>{projects.length ? "No matching creations." : "Your creative space is ready."}</h3>
            <p>{projects.length ? "Try another search term." : "Your first idea does not need to be complete. Give it a name and let it take shape."}</p>
            {!projects.length && <button type="button" className="studio-primary-button" onClick={() => setShowCreator(true)}>BEGIN WITH AN IDEA →</button>}
          </div>
        )}
      </section>

      <p className="studio-foundation-note">Your projects are currently saved in this browser. Secure account sync, AI-assisted creation, file generation and publishing connections are part of the next Studio development layer.</p>
    </main>
  );
}
