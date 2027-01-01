import React from "react";
import { addAcademyLearningRecord } from "./academyLearningRecords";

const STORAGE_KEY = "blinkita_academy_capstone_drafts_v1";

const projectFields = [
  { id: "projectTitle", label: "PROJECT TITLE", hint: "Give your project a clear working title.", placeholder: "My project title" },
  { id: "question", label: "STARTING POINT & PURPOSE", hint: "What do you want to explore, improve, create or contribute? Why does it matter?", placeholder: "Describe the starting point and purpose..." },
  { id: "approach", label: "MY APPROACH & PLAN", hint: "Describe the steps you intend to take, the resources you need and how you will work.", placeholder: "Outline your approach and practical steps..." },
  { id: "work", label: "MY WORK / PRACTICAL APPLICATION", hint: "Record what you have actually done so far. You can add links to external work in the field below.", placeholder: "Describe your work, practice, prototype or observations..." },
  { id: "evidence", label: "EVIDENCE & SOURCES", hint: "List observations, examples, references, feedback or other material that supports your work. Do not include private information without permission.", placeholder: "List evidence, sources, links or feedback..." },
  { id: "reflection", label: "INTEGRATION & REFLECTION", hint: "What have you learned? What changed? What remains uncertain or needs more attention?", placeholder: "Reflect on your learning and experience..." },
  { id: "nextSteps", label: "NEXT STEPS", hint: "What will you improve, complete or explore next?", placeholder: "Write your next practical steps..." }
];

function readDraft(domainId) {
  if (typeof window === "undefined") return {};
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return all[domainId] || {};
  } catch {
    return {};
  }
}

function buildSubmissionPackage(domainId, domainTitle, certification, draft) {
  return {
    schema: "blinkita-academy-capstone-submission",
    schemaVersion: 1,
    domainId,
    domainTitle,
    projectTitle: draft.projectTitle || "",
    projectBrief: certification.task,
    evidenceRequested: certification.evidence,
    presentationFormat: draft.format || "",
    externalLink: draft.externalLink || "",
    sections: Object.fromEntries(projectFields.map(field => [field.id, draft[field.id] || ""])),
    exportedAt: new Date().toISOString(),
    status: "learner-prepared-export-not-submitted",
    notice: "This file is a learner-prepared project package. Exporting it does not submit it to BLINKITA Academy or verify its author."
  };
}

function buildExport(domainTitle, certification, draft) {
  const lines = [
    "BLINKITA ACADEMY · DOMAIN CAPSTONE DRAFT",
    domainTitle,
    certification.title,
    "",
    "PROJECT TASK",
    certification.task,
    "",
    "PROJECT PRESENTATION FORMAT",
    draft.format || "Not selected",
    "",
    "EXTERNAL WORK LINK",
    draft.externalLink || "Not provided",
    ""
  ];
  projectFields.forEach(field => {
    lines.push(field.label, draft[field.id] || "Not completed", "");
  });
  lines.push(
    "IMPORTANT",
    "This is a learner-prepared draft saved locally. It has not been submitted, reviewed or approved by BLINKITA Academy."
  );
  return lines.join("\n");
}

export default function AcademyCapstoneWorkspace({ domainId, domainTitle, certification }) {
  const [draft, setDraft] = React.useState(() => readDraft(domainId));
  const [saveState, setSaveState] = React.useState("Saved on this device");
  const [lastSaved, setLastSaved] = React.useState(() => readDraft(domainId).updatedAt || null);
  const workspaceId = React.useId();

  React.useEffect(() => {
    setDraft(readDraft(domainId));
    setLastSaved(readDraft(domainId).updatedAt || null);
    setSaveState("Saved on this device");
  }, [domainId]);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
        const next = { ...draft, updatedAt: new Date().toISOString() };
        all[domainId] = next;
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
        setLastSaved(next.updatedAt);
        setSaveState("Saved on this device");
      } catch {
        setSaveState("Browser storage unavailable · export your draft");
      }
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [draft, domainId]);

  const updateField = (field, value) => {
    setDraft(current => ({ ...current, [field]: value }));
    setSaveState("Saving…");
  };

  const exportDraft = () => {
    const content = buildExport(domainTitle, certification, draft);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `blinkita-${domainId}-capstone-draft.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    addAcademyLearningRecord({
      type: "capstone_export",
      title: `${domainTitle} · Capstone draft`,
      detail: "Exported a learner-prepared project draft as a text file."
    });
  };

  const exportSubmissionPackage = () => {
    const payload = buildSubmissionPackage(domainId, domainTitle, certification, draft);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `blinkita-${domainId}-capstone-submission.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    addAcademyLearningRecord({
      type: "capstone_submission_package_export",
      title: `${domainTitle} · Capstone submission package`,
      detail: "Exported a portable JSON project package. It has not been submitted or reviewed."
    });
  };

  const completedFields = projectFields.filter(field => (draft[field.id] || "").trim().length > 0).length;

  return (
    <section className="academy-capstone-workspace" aria-labelledby={`${workspaceId}-title`}>
      <div className="academy-capstone-workspace-heading">
        <span>YOUR PROJECT WORKSPACE</span>
        <h4 id={`${workspaceId}-title`}>Build your {domainTitle} capstone</h4>
        <p>Use this space to develop your project at your own pace. Your writing is saved in this browser on this device.</p>
      </div>
      <div className="academy-capstone-task-reminder">
        <strong>YOUR PROJECT BRIEF</strong>
        <p>{certification.task}</p>
      </div>
      <div className="academy-capstone-evidence-reminder">
        <strong>WHAT YOUR PROJECT SHOULD INCLUDE</strong>
        <ul>{certification.evidence.map(item => <li key={item}>{item}</li>)}</ul>
      </div>
      <div className="academy-capstone-progress" aria-live="polite">
        <span>{completedFields} of {projectFields.length} writing sections started</span>
        <span>{saveState}{lastSaved ? ` · ${new Date(lastSaved).toLocaleString()}` : ""}</span>
      </div>
      <div className="academy-capstone-fields">
        {projectFields.map(field => (
          <label className="academy-capstone-field" htmlFor={`${workspaceId}-${field.id}`} key={field.id}>
            <strong>{field.label}</strong>
            <small>{field.hint}</small>
            <textarea
              id={`${workspaceId}-${field.id}`}
              value={draft[field.id] || ""}
              onChange={event => updateField(field.id, event.target.value)}
              placeholder={field.placeholder}
              rows={field.id === "projectTitle" ? 2 : 4}
            />
          </label>
        ))}
      </div>
      <div className="academy-capstone-extra-fields">
        <label htmlFor={`${workspaceId}-format`}>
          <strong>HOW I PLAN TO PRESENT MY WORK</strong>
          <select id={`${workspaceId}-format`} value={draft.format || ""} onChange={event => updateField("format", event.target.value)}>
            <option value="">Choose a presentation format</option>
            {certification.formats.map(format => <option key={format} value={format}>{format}</option>)}
          </select>
        </label>
        <label htmlFor={`${workspaceId}-link`}>
          <strong>LINK TO MY WORK (OPTIONAL)</strong>
          <input id={`${workspaceId}-link`} type="url" value={draft.externalLink || ""} onChange={event => updateField("externalLink", event.target.value)} placeholder="https://..." />
          <small>Use a link to material you have chosen to host elsewhere. Check its sharing and privacy settings before adding it.</small>
        </label>
      </div>
      <div className="academy-capstone-actions">
        <button type="button" onClick={exportDraft}>EXPORT MY PROJECT DRAFT (.TXT)</button>
        <button type="button" onClick={exportSubmissionPackage}>PREPARE PROJECT PACKAGE (.JSON)</button>
      </div>
      <p className="academy-capstone-disclaimer">The JSON package can be transferred to a reviewer and imported into the review workspace. It is still a manual file handoff, not a secure online submission. Share it only through a channel you trust.</p>
      <p className="academy-capstone-disclaimer">Your draft is private to this browser storage. It is not uploaded or submitted to BLINKITA Academy, and it has not been reviewed. The exported text file is yours to keep. Formal project submission, mentor feedback and competence certification will require a connected review process.</p>
    </section>
  );
}
