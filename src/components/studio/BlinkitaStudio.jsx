import React, { useEffect, useMemo, useState } from "react";
import "./BlinkitaStudio.css";
import {
  STUDIO_CREATION_TYPES,
  STUDIO_STAGES,
  StudioProjects
} from "../../core/studio/StudioProjects";

const EMPTY_FORM = { title: "", type: "book", brief: "" };

function BookWorkspace({ project, onUpdate, onClose }) {
  const book = project.book || { subtitle: "", audience: "", promise: "", voice: "", chapters: [] };
  const [activeChapterId, setActiveChapterId] = useState(book.chapters[0]?.id || "");
  const activeChapter = book.chapters.find(chapter => chapter.id === activeChapterId) || book.chapters[0];

  function updateBook(patch) {
    onUpdate({ book: { ...book, ...patch } });
  }

  function updateChapter(chapterId, patch) {
    updateBook({
      chapters: book.chapters.map(chapter =>
        chapter.id === chapterId ? { ...chapter, ...patch } : chapter
      )
    });
  }

  function addChapter() {
    const chapter = {
      id: `chapter-${Date.now()}`,
      title: `Chapter ${book.chapters.length + 1}`,
      purpose: "",
      draft: ""
    };
    updateBook({ chapters: [...book.chapters, chapter] });
    setActiveChapterId(chapter.id);
  }

  function removeChapter(chapterId) {
    if (book.chapters.length <= 1) return;
    const remaining = book.chapters.filter(chapter => chapter.id !== chapterId);
    updateBook({ chapters: remaining });
    if (activeChapterId === chapterId) setActiveChapterId(remaining[0].id);
  }

  function exportManuscript() {
    const lines = [
      project.title,
      book.subtitle,
      "",
      `ABOUT THIS BOOK`,
      project.brief,
      `For: ${book.audience || "Not specified"}`,
      `Reader promise: ${book.promise || "Not specified"}`,
      `Writing voice: ${book.voice || "Not specified"}`,
      "",
      ...book.chapters.flatMap((chapter, index) => [
        `${index + 1}. ${chapter.title}`,
        chapter.purpose,
        "",
        chapter.draft,
        "",
        ""
      ])
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-book"}-manuscript.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="studio-book-workspace" aria-labelledby="studio-book-title">
      <div className="studio-book-topbar">
        <div>
          <span className="studio-section-eyebrow">BOOK CREATOR™ · YOUR MANUSCRIPT</span>
          <h2 id="studio-book-title">{project.title}</h2>
          <p>Your book takes shape one clear decision and one chapter at a time. Your changes save automatically in this browser.</p>
        </div>
        <button type="button" className="studio-secondary-button" onClick={onClose}>← BACK TO MY CREATIONS</button>
      </div>

      <div className="studio-book-layout">
        <aside className="studio-book-sidebar">
          <span className="studio-section-eyebrow">YOUR BOOK STRUCTURE</span>
          <div className="studio-chapter-list">
            {book.chapters.map((chapter, index) => (
              <button
                type="button"
                key={chapter.id}
                className={`studio-chapter-nav ${activeChapter?.id === chapter.id ? "is-active" : ""}`}
                onClick={() => setActiveChapterId(chapter.id)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{chapter.title || "Untitled chapter"}</strong>
                <small>{chapter.draft?.trim() ? "DRAFT STARTED" : "NOT STARTED"}</small>
              </button>
            ))}
          </div>
          <button type="button" className="studio-add-chapter" onClick={addChapter}>＋ ADD A CHAPTER</button>
          <button type="button" className="studio-export-button" onClick={exportManuscript}>↓ EXPORT MANUSCRIPT (.TXT)</button>
        </aside>

        <div className="studio-book-main">
          <details className="studio-book-planning" open>
            <summary>BOOK FOUNDATION <span>Define the heart of your book</span></summary>
            <div className="studio-book-foundation-grid">
              <label className="studio-field">
                <span>SUBTITLE</span>
                <input value={book.subtitle} onChange={event => updateBook({ subtitle: event.target.value })} placeholder="A subtitle, if you have one" />
              </label>
              <label className="studio-field">
                <span>WHO IS THIS BOOK FOR?</span>
                <input value={book.audience} onChange={event => updateBook({ audience: event.target.value })} placeholder="Describe your intended reader" />
              </label>
              <label className="studio-field">
                <span>WHAT WILL THE READER TAKE AWAY?</span>
                <textarea rows={2} value={book.promise} onChange={event => updateBook({ promise: event.target.value })} placeholder="What understanding, experience or change does this book offer?" />
              </label>
              <label className="studio-field">
                <span>HOW SHOULD THE BOOK SOUND?</span>
                <textarea rows={2} value={book.voice} onChange={event => updateBook({ voice: event.target.value })} placeholder="For example: warm, practical, thoughtful, playful..." />
              </label>
            </div>
          </details>

          {activeChapter ? (
            <div className="studio-chapter-editor">
              <div className="studio-chapter-editor-heading">
                <div>
                  <span className="studio-section-eyebrow">CHAPTER {book.chapters.findIndex(chapter => chapter.id === activeChapter.id) + 1}</span>
                  <h3>Shape this chapter.</h3>
                </div>
                {book.chapters.length > 1 && (
                  <button type="button" className="studio-delete-button" onClick={() => removeChapter(activeChapter.id)}>REMOVE CHAPTER</button>
                )}
              </div>
              <label className="studio-field">
                <span>CHAPTER TITLE</span>
                <input value={activeChapter.title} onChange={event => updateChapter(activeChapter.id, { title: event.target.value })} placeholder="Name this chapter" />
              </label>
              <label className="studio-field">
                <span>WHAT SHOULD THIS CHAPTER DO?</span>
                <textarea rows={3} value={activeChapter.purpose} onChange={event => updateChapter(activeChapter.id, { purpose: event.target.value })} placeholder="The key idea, story or question this chapter will explore..." />
              </label>
              <label className="studio-field studio-manuscript-field">
                <span>YOUR MANUSCRIPT</span>
                <textarea
                  rows={16}
                  value={activeChapter.draft}
                  onChange={event => updateChapter(activeChapter.id, { draft: event.target.value })}
                  placeholder="Begin writing here. You can write freely, develop an outline or paste a draft you already have..."
                />
              </label>
              <div className="studio-editor-save-state"><span className="studio-save-dot" /> SAVED AUTOMATICALLY IN THIS BROWSER</div>
            </div>
          ) : (
            <div className="studio-empty-state"><h3>Your book structure is ready.</h3><button type="button" className="studio-primary-button" onClick={addChapter}>ADD YOUR FIRST CHAPTER</button></div>
          )}
        </div>
      </div>
    </section>
  );
}


function ProjectWorkspace({ project, onUpdate, onClose }) {
  const workspace = project.workspace || { purpose: "", audience: "", outcome: "", requirements: "", notes: "" };
  const isApp = project.type === "app";
  const type = STUDIO_CREATION_TYPES.find(item => item.id === project.type);
  const [activeStage, setActiveStage] = useState(project.stage || "idea");
  useEffect(() => { setActiveStage(project.stage || "idea"); }, [project.id, project.stage]);
  function updateWorkspace(patch) { onUpdate({ workspace: { ...workspace, ...patch } }); }
  function changeStage(stage) { setActiveStage(stage); onUpdate({ stage }); }
  return (
    <section className="studio-project-workspace" aria-labelledby="studio-project-workspace-title">
      <div className="studio-project-workspace-topbar"><div>
        <span className="studio-section-eyebrow">{type?.label || "CREATION"} · YOUR WORKSPACE</span>
        <h2 id="studio-project-workspace-title">{project.title}</h2>
        <p>{isApp ? "Shape your app from the first idea. Define what it should do, who it serves and what needs to be built." : "A dedicated space for your ideas, decisions and working material. Develop the project step by step."}</p>
      </div><button type="button" className="studio-secondary-button" onClick={onClose}>← BACK TO MY CREATIONS</button></div>
      <div className="studio-workspace-stage-panel"><span className="studio-section-eyebrow">YOUR CREATION PATH</span>
        <div className="studio-workspace-stage-list">{STUDIO_STAGES.map((stage, index) => <button type="button" key={stage.id} className={"studio-workspace-stage " + (activeStage === stage.id ? "is-active" : "")} onClick={() => changeStage(stage.id)}><span>0{index + 1}</span><strong>{stage.label}</strong></button>)}</div>
        <p className="studio-workspace-stage-hint">Choose a stage to focus your work. Your project and notes are saved in this browser.</p>
      </div>
      <div className="studio-workspace-grid"><div className="studio-workspace-main">
        <div className="studio-workspace-section"><span className="studio-section-eyebrow">{isApp ? "APP FOUNDATION" : "PROJECT FOUNDATION"}</span><h3>{isApp ? "What are we building?" : "Give your idea direction."}</h3>
          <label className="studio-field"><span>{isApp ? "WHAT PROBLEM SHOULD YOUR APP SOLVE?" : "WHAT IS THE PURPOSE OF THIS CREATION?"}</span><textarea rows={4} value={workspace.purpose} onChange={event => updateWorkspace({ purpose: event.target.value })} placeholder={isApp ? "Describe the need, challenge or opportunity your app will address..." : "Describe what you want to create and why it matters..."} /></label>
          <label className="studio-field"><span>{isApp ? "WHO WILL USE THIS APP?" : "WHO IS THIS FOR?"}</span><textarea rows={3} value={workspace.audience} onChange={event => updateWorkspace({ audience: event.target.value })} placeholder="Describe the people this creation is intended to serve..." /></label>
          <label className="studio-field"><span>{isApp ? "WHAT SHOULD THE APP MAKE POSSIBLE?" : "WHAT SHOULD THE FINAL RESULT ACHIEVE?"}</span><textarea rows={3} value={workspace.outcome} onChange={event => updateWorkspace({ outcome: event.target.value })} placeholder="What should someone be able to experience, understand or do?" /></label>
        </div>
        <div className="studio-workspace-section"><span className="studio-section-eyebrow">{isApp ? "FEATURES & EXPERIENCE" : "SCOPE & REQUIREMENTS"}</span><h3>{isApp ? "What should be inside the app?" : "What will this creation need?"}</h3>
          <label className="studio-field"><span>{isApp ? "KEY FEATURES, PAGES OR SCREENS" : "IMPORTANT ELEMENTS, MATERIALS OR REQUIREMENTS"}</span><textarea rows={7} value={workspace.requirements} onChange={event => updateWorkspace({ requirements: event.target.value })} placeholder={isApp ? "List the features, pages, user journeys or tools you imagine. Start with a rough list..." : "Capture the elements, resources or decisions this project may need..."} /></label>
        </div>
      </div><aside className="studio-workspace-side"><div className="studio-workspace-section"><span className="studio-section-eyebrow">YOUR PROJECT NOTES</span><h3>Keep your thinking here.</h3>
        <label className="studio-field"><span>IDEAS, DECISIONS & NEXT STEPS</span><textarea rows={14} value={workspace.notes} onChange={event => updateWorkspace({ notes: event.target.value })} placeholder="Add ideas, questions, decisions or anything you want to remember..." /></label>
      </div><div className="studio-workspace-save"><span className="studio-save-dot" /> SAVED AUTOMATICALLY IN THIS BROWSER</div></aside></div>
    </section>
  );
}

export default function BlinkitaStudio() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showCreator, setShowCreator] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [openProjectId, setOpenProjectId] = useState(null);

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

  function updateProject(projectId, updates) {
    StudioProjects.update(projectId, updates);
    refreshProjects();
  }

  function createProject(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const project = StudioProjects.create(form);
    refreshProjects();
    setForm(EMPTY_FORM);
    setShowCreator(false);
    setOpenProjectId(project.id);
    setNotice("Your project has been saved in this browser.");
    window.setTimeout(() => setNotice(""), 4200);
  }

  function advanceProject(project) {
    const currentIndex = STUDIO_STAGES.findIndex(stage => stage.id === project.stage);
    const nextStage = STUDIO_STAGES[Math.min(currentIndex + 1, STUDIO_STAGES.length - 1)];
    if (!nextStage || nextStage.id === project.stage) return;
    updateProject(project.id, { stage: nextStage.id });
  }

  function removeProject(project) {
    if (!window.confirm(`Delete “${project.title}” from this browser?`)) return;
    StudioProjects.remove(project.id);
    if (openProjectId === project.id) setOpenProjectId(null);
    refreshProjects();
  }

  const openProject = projects.find(project => project.id === openProjectId);

  return (
    <main className="blinkita-studio">
      <section className="studio-header">
        <div className="studio-kicker">BLINKITA STUDIO™ · YOUR CREATIVE SPACE</div>
        <h1>CREATE ANYTHING.</h1>
        <p>Bring an idea. BLINKITA Studio gives it a place to grow, from the first thought to a creation ready to share with the world.</p>
      </section>

      {openProject ? (
        {openProject.type === "book" ? (
          <BookWorkspace
            key={openProject.id}
            project={openProject}
            onUpdate={updates => updateProject(openProject.id, updates)}
            onClose={() => setOpenProjectId(null)}
          />
        ) : (
          <ProjectWorkspace
            key={openProject.id}
            project={openProject}
            onUpdate={updates => updateProject(openProject.id, updates)}
            onClose={() => setOpenProjectId(null)}
          />
        )}
      ) : (
        <>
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
                <input value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="Give your creation a working title" maxLength={100} required />
              </label>
              <fieldset className="studio-type-fieldset">
                <legend>CHOOSE A CREATION TYPE</legend>
                <div className="studio-type-grid">
                  {STUDIO_CREATION_TYPES.map(type => (
                    <button type="button" key={type.id} className={`studio-type-option ${form.type === type.id ? "is-selected" : ""}`} onClick={() => setForm(current => ({ ...current, type: type.id }))} aria-pressed={form.type === type.id}>
                      <span className="studio-type-icon" aria-hidden="true">{type.icon}</span>
                      <span className="studio-type-label">{type.label}</span>
                      <span className="studio-type-description">{type.description}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="studio-field">
                <span>TELL US A LITTLE ABOUT YOUR IDEA</span>
                <textarea value={form.brief} onChange={event => setForm(current => ({ ...current, brief: event.target.value }))} placeholder="What is it about? Who is it for? What would you love it to become? Start anywhere..." rows={4} maxLength={3000} />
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
            {projects.length > 0 && <input className="studio-project-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search your projects..." aria-label="Search your projects" />}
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
                        {STUDIO_STAGES.map((item, index) => <span key={item.id} className={index <= stageIndex ? "is-complete" : ""} />)}
                      </div>
                      <div className="studio-project-card-bottom">
                        <small>Updated {new Date(project.updatedAt).toLocaleDateString()}</small>
                        <div className="studio-project-actions">
                          <button type="button" className="studio-text-button" onClick={() => setOpenProjectId(project.id)}>{project.type === "book" ? "OPEN BOOK CREATOR" : "OPEN PROJECT WORKSPACE"} →</button>
                          {stageIndex < STUDIO_STAGES.length - 1 && <button type="button" className="studio-text-button" onClick={() => advanceProject(project)}>MOVE TO {STUDIO_STAGES[stageIndex + 1].label} →</button>}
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
          <p className="studio-foundation-note">Projects are currently saved in this browser. Secure account sync, AI-assisted creation, designed exports and publishing connections are still to come.</p>
        </>
      )}
    </main>
  );
}
