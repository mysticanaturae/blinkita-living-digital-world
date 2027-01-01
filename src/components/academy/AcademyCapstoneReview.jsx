import React from "react";
import academyDomainCertifications from "./academyDomainCertifications";
import { academyDomains } from "./academyCurriculum";

const STORAGE_KEY = "blinkita_academy_capstone_reviews_v1";
const EVENT_NAME = "blinkita-academy-progress-change";
const PASS_SCORE = 3;

function readReviews() {
  try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}"); }
  catch { return {}; }
}
function printMasterCompetenceCertificate(learnerName) {
  const popup = window.open("", "_blank");
  if (!popup) { window.alert("Please allow pop-ups to print your certificate."); return; }
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>BLINKITA Academy · Thirteen-Domain Certificate</title><style>*{box-sizing:border-box}body{margin:0;padding:30px;background:#f3f0e8;color:#29483e;font-family:Georgia,serif}.certificate{display:flex;min-height:690px;max-width:1000px;margin:auto;padding:60px;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#fffefa;border:1px solid #b99559;outline:8px solid #e8e1d2;outline-offset:-20px}.brand{color:#9a773f;font:800 13px Arial;letter-spacing:6px}.eyebrow{margin-top:48px;color:#6c8277;font:800 10px Arial;letter-spacing:3px}h1{margin:18px 0;color:#285a4b;font-size:34px;font-weight:400}.name{margin:20px 0;color:#a77a36;font-size:38px}.detail{max-width:760px;color:#315b4d;font-size:18px;line-height:1.7}.meta{margin-top:26px;color:#718078;font:12px Arial}.note{max-width:720px;margin-top:28px;color:#7b877f;font:10px/1.6 Arial}@media print{body{padding:0;background:#fff}.certificate{min-height:96vh}@page{size:landscape;margin:10mm}}</style></head><body><main class="certificate"><div class="brand">BLINKITA ACADEMY</div><div class="eyebrow">THIRTEEN-DOMAIN CAPSTONE PORTFOLIO · REVIEWED</div><h1>Thirteen-Domain Demonstrated Competence</h1><p>This certificate recognises capstone projects reviewed against the BLINKITA Academy criteria in all thirteen learning domains.</p><div class="name">' + escapeHtml(learnerName || "Learner") + '</div><p class="detail">TIME · BODY · MIND · SOUL · SPIRIT · LIFE · HUMANITY · DIGITAL · BUSINESS · CIVILIZATION · RESILIENCE · CREATION · CIRCLE</p><p class="meta">All thirteen local review records meet the competence threshold · ' + escapeHtml(dateLabel(new Date().toISOString())) + '</p><p class="note">This certificate is based on nine human review records stored locally on this device. Reviewer identities and project evidence are not centrally authenticated. It is not an accredited academic qualification or professional licence.</p></main><script>window.onload=function(){window.print();};</script></body></html>';
  popup.document.open(); popup.document.write(html); popup.document.close();
}

function freshDraft(domainId) {
  const blueprint = academyDomainCertifications.find(item => item.domainId === domainId);
  return {
    projectTitle: "", materialReviewed: "", feedback: "", reviewerName: "", attested: false,
    scores: Object.fromEntries((blueprint ? blueprint.criteria : []).map((item, index) => [index, ""]))
  };
}
function dateLabel(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(Number.isNaN(date.getTime()) ? new Date() : date);
}
function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
}
function printCompetenceCertificate(learnerName, domain, review) {
  const popup = window.open("", "_blank");
  if (!popup) { window.alert("Please allow pop-ups to print your certificate."); return; }
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>BLINKITA Academy Certificate</title><style>*{box-sizing:border-box}body{margin:0;padding:30px;background:#f3f0e8;color:#29483e;font-family:Georgia,serif}.certificate{display:flex;min-height:690px;max-width:1000px;margin:auto;padding:60px;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#fffefa;border:1px solid #b99559;outline:8px solid #e8e1d2;outline-offset:-20px}.brand{color:#9a773f;font:800 13px Arial;letter-spacing:6px}.eyebrow{margin-top:48px;color:#6c8277;font:800 10px Arial;letter-spacing:3px}h1{margin:18px 0;color:#285a4b;font-size:36px;font-weight:400}.name{margin:20px 0;color:#a77a36;font-size:38px}.detail{color:#315b4d;font-size:22px}.meta{margin-top:26px;color:#718078;font:12px Arial}.note{max-width:700px;margin-top:28px;color:#7b877f;font:10px/1.6 Arial}@media print{body{padding:0;background:#fff}.certificate{min-height:96vh}@page{size:landscape;margin:10mm}}</style></head><body><main class="certificate"><div class="brand">BLINKITA ACADEMY</div><div class="eyebrow">CAPSTONE PROJECT · REVIEWED</div><h1>Certificate of Demonstrated Competence</h1><p>This certificate recognises successful assessment of a domain capstone project against the BLINKITA Academy review criteria.</p><div class="name">' + escapeHtml(learnerName || "Learner") + '</div><p class="detail">' + escapeHtml(domain.name) + '<br>' + escapeHtml(review.projectTitle) + '</p><p class="meta">Reviewed by ' + escapeHtml(review.reviewerName) + ' · ' + escapeHtml(dateLabel(review.reviewedAt)) + '</p><p class="note">This is a local learning record. Reviewer identity and project evidence are not centrally verified. It is not an accredited academic qualification or professional licence.</p></main><script>window.onload=function(){window.print();};</script></body></html>';
  popup.document.open(); popup.document.write(html); popup.document.close();
}

export default function AcademyCapstoneReview({ learnerName = "" }) {
  const [version, setVersion] = React.useState(0);
  const [drafts, setDrafts] = React.useState(() => Object.fromEntries(academyDomains.map(domain => [domain.id, freshDraft(domain.id)])));
  const reviews = React.useMemo(() => readReviews(), [version]);
  const passedCount = academyDomains.filter(domain => reviews[domain.id] && reviews[domain.id].passed).length;
  const allPassed = passedCount === academyDomains.length;

  React.useEffect(() => {
    const refresh = () => setVersion(value => value + 1);
    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const importProjectPackage = (domain, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result || ""));
        if (
          payload.schema !== "blinkita-academy-capstone-submission" ||
          payload.schemaVersion !== 1 ||
          payload.domainId !== domain.id ||
          !payload.sections ||
          typeof payload.sections !== "object"
        ) {
          window.alert("This file is not a valid project package for the selected domain.");
          return;
        }
        const sections = payload.sections;
        setDrafts(current => ({
          ...current,
          [domain.id]: {
            ...(current[domain.id] || freshDraft(domain.id)),
            projectTitle: String(payload.projectTitle || sections.projectTitle || ""),
            materialReviewed: [
              "Imported learner project package",
              "Exported: " + String(payload.exportedAt || "date not supplied"),
              "Presentation format: " + String(payload.presentationFormat || "not selected"),
              "External link: " + String(payload.externalLink || "not provided"),
              "",
              ...Object.entries(sections).map(([key, value]) => key.toUpperCase() + ":\n" + String(value || ""))
            ].join("\n\n"),
            importedPackage: true
          }
        }));
        window.alert("Project package imported into this review form. Please inspect the actual work and complete every assessment field before saving a review.");
      } catch {
        window.alert("The selected file could not be read as a project package.");
      }
    };
    reader.onerror = () => window.alert("The selected file could not be read.");
    reader.readAsText(file);
  };

  const update = (domainId, field, value) => setDrafts(current => ({
    ...current,
    [domainId]: { ...(current[domainId] || freshDraft(domainId)), [field]: value }
  }));
  const updateScore = (domainId, index, value) => setDrafts(current => {
    const draft = current[domainId] || freshDraft(domainId);
    return { ...current, [domainId]: { ...draft, scores: { ...draft.scores, [index]: value } } };
  });

  const save = domain => {
    const draft = drafts[domain.id] || freshDraft(domain.id);
    const blueprint = academyDomainCertifications.find(item => item.domainId === domain.id);
    const scores = blueprint.criteria.map((item, index) => Number(draft.scores[index] || 0));
    const complete = draft.projectTitle.trim() && draft.materialReviewed.trim() && draft.feedback.trim() &&
      draft.reviewerName.trim() && draft.attested && scores.every(score => score >= 1 && score <= 4);
    if (!complete) {
      window.alert("Complete the project details, reviewer information, all five scores, feedback and reviewer attestation.");
      return;
    }
    const record = {
      projectTitle: draft.projectTitle.trim(),
      materialReviewed: draft.materialReviewed.trim(),
      feedback: draft.feedback.trim(),
      reviewerName: draft.reviewerName.trim(),
      scores,
      passed: scores.every(score => score >= PASS_SCORE),
      reviewedAt: new Date().toISOString(),
      attested: true
    };
    try {
      const all = readReviews();
      all[domain.id] = record;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      setVersion(value => value + 1);
      window.dispatchEvent(new Event(EVENT_NAME));
      window.alert(record.passed
        ? "Review saved. The competence certificate is unlocked for this domain on this device."
        : "Review saved. The competence threshold has not been met. The learner needs revision and a further review.");
    } catch {
      window.alert("The review could not be saved in this browser.");
    }
  };

  return <section className="academy-capstone-review">
    <div className="academy-capstone-review-intro">
      <span>CAPSTONE PROJECT REVIEW</span>
      <h4>Certificate of Demonstrated Competence</h4>
      <p>Review the learner's actual project and evidence, score each criterion and record constructive feedback. A certificate unlocks only when every criterion receives at least 3 out of 4.</p>
      <p className="academy-capstone-review-boundary">This is a manual assessor workspace. The assessor must personally inspect the project outside this form. Reviews are stored only in this browser on this device; this is not an online submission portal, and reviewer identity or evidence is not centrally verified.</p>
    </div>
    <div className="academy-domain-review-progress"><strong>{passedCount} / 9</strong><span>CAPSTONE PROJECTS RECORDED AS MEETING THE COMPETENCE THRESHOLD</span></div>
    <div className="academy-capstone-review-list">
      {academyDomains.map(domain => {
        const blueprint = academyDomainCertifications.find(item => item.domainId === domain.id);
        const draft = drafts[domain.id] || freshDraft(domain.id);
        const saved = reviews[domain.id];
        const passed = Boolean(saved && saved.passed);
        return <details className={"academy-capstone-review-item" + (passed ? " is-passed" : "")} key={domain.id}>
          <summary><span><strong>{domain.number} · {domain.name}</strong><small>{passed ? "COMPETENCE REVIEW PASSED" : saved ? "REVIEW SAVED · REVISION REQUIRED" : "AWAITING PROJECT REVIEW"}</small></span><span aria-hidden="true">+</span></summary>
          <div className="academy-capstone-review-body">
            <p className="academy-capstone-review-task">{blueprint.task}</p>
            <label className="academy-capstone-review-import"><strong>IMPORT LEARNER PROJECT PACKAGE (.JSON)</strong><input type="file" accept="application/json,.json" onChange={event => { importProjectPackage(domain, event.target.files?.[0]); event.target.value = ""; }}/><small>Importing fills the project details for your review. It does not verify authorship or replace inspection of the original work.</small></label>
            <label><strong>PROJECT TITLE</strong><input value={draft.projectTitle} onChange={event => update(domain.id, "projectTitle", event.target.value)} placeholder="Title of the project reviewed"/></label>
            <label><strong>WHAT MATERIAL DID YOU PERSONALLY REVIEW?</strong><textarea rows="3" value={draft.materialReviewed} onChange={event => update(domain.id, "materialReviewed", event.target.value)} placeholder="Identify the documents, demonstration, presentation, prototype or evidence you inspected."/></label>
            <div className="academy-capstone-review-rubric"><strong>ASSESSMENT RUBRIC · RATE EACH CRITERION</strong>
              {blueprint.criteria.map((criterion, index) => <label key={criterion}><span>{index + 1}. {criterion}</span><select value={draft.scores[index] || ""} onChange={event => updateScore(domain.id, index, event.target.value)}><option value="">Select score</option><option value="1">1 · Not yet demonstrated</option><option value="2">2 · Partly demonstrated</option><option value="3">3 · Competently demonstrated</option><option value="4">4 · Strongly demonstrated</option></select></label>)}
            </div>
            <label><strong>ASSESSOR FEEDBACK &amp; RECOMMENDATIONS</strong><textarea rows="4" value={draft.feedback} onChange={event => update(domain.id, "feedback", event.target.value)} placeholder="Record strengths, gaps, evidence and practical recommendations."/></label>
            <label><strong>ASSESSOR / REVIEWER NAME</strong><input value={draft.reviewerName} onChange={event => update(domain.id, "reviewerName", event.target.value)} placeholder="Full name of the person who reviewed the work"/></label>
            <label className="academy-capstone-review-attestation"><input type="checkbox" checked={draft.attested} onChange={event => update(domain.id, "attested", event.target.checked)}/><span>I confirm that I personally inspected the project material identified above and that these scores and comments reflect my review.</span></label>
            <button type="button" className="academy-capstone-review-save" onClick={() => save(domain)}>SAVE PROJECT REVIEW</button>
            {saved && <div className={"academy-capstone-review-result" + (passed ? " is-passed" : "")}><strong>{passed ? "COMPETENCE THRESHOLD MET" : "COMPETENCE THRESHOLD NOT YET MET"}</strong><p>{passed ? "Every criterion received at least 3/4. The individual competence certificate is unlocked." : "At least one criterion scored below 3/4. The learner needs revision and another review."}</p><small>Last saved · {dateLabel(saved.reviewedAt)} · Reviewer: {saved.reviewerName}</small>{passed && <button type="button" onClick={() => printCompetenceCertificate(learnerName, domain, saved)}>PRINT COMPETENCE CERTIFICATE</button>}</div>}
          </div>
        </details>;
      })}
    </div>
    <div className={"academy-domain-master-certificate" + (allPassed ? " is-earned" : "")}><div><span>THE COMPLETE THIRTEEN-DOMAIN CAPSTONE MILESTONE</span><h4>Thirteen-Domain Demonstrated Competence</h4><p>{allPassed ? "All thirteen capstone reviews are recorded as meeting the competence threshold." : (13 - passedCount) + " more capstone review(s) must meet the competence threshold before this certificate is unlocked."}</p></div><button type="button" disabled={!allPassed} onClick={() => printMasterCompetenceCertificate(learnerName)}>PRINT THIRTEEN-DOMAIN COMPETENCE CERTIFICATE</button></div>
  </section>;
}
