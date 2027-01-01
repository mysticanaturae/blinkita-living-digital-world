import React from "react";
import { academyDomains } from "./academyCurriculum";
import AcademyCapstoneReview from "./AcademyCapstoneReview";

const ASSESSMENT_STORAGE_KEY = "blinkita_academy_domain_assessments_v1";
const NAME_STORAGE_KEY = "blinkita_academy_certificate_name_v1";
const PROGRESS_EVENT = "blinkita-academy-progress-change";

function readAssessments() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(ASSESSMENT_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function formatDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(new Date());
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(date);
}

function printCertificate({ learnerName, title, subtitle, description, date, detail }) {
  const safeName = escapeHtml(learnerName.trim() || "Learner");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BLINKITA Academy · Certificate</title><style>
    *{box-sizing:border-box}body{margin:0;padding:30px;background:#f3f0e8;color:#29483e;font-family:Georgia,serif}.certificate{position:relative;display:flex;min-height:690px;max-width:1000px;margin:auto;padding:65px 70px;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#fffefa;border:1px solid #b99559;outline:8px solid #e8e1d2;outline-offset:-20px}.brand{color:#9a773f;font:800 13px Arial,sans-serif;letter-spacing:6px}.eyebrow{margin-top:55px;color:#6c8277;font:800 10px Arial,sans-serif;letter-spacing:3px}.certificate h1{margin:17px 0 8px;color:#285a4b;font-size:38px;font-weight:400}.subtitle{margin:0;color:#8a6a35;font:700 12px Arial,sans-serif;letter-spacing:2px}.description{max-width:690px;margin:28px auto 8px;color:#5d7067;font:15px/1.75 Arial,sans-serif}.name{max-width:100%;margin:18px 0 12px;color:#a77a36;font-size:38px;overflow-wrap:anywhere}.detail{max-width:720px;margin:12px auto;color:#315b4d;font-size:22px;line-height:1.45}.rule{width:180px;margin:28px auto;border-top:1px solid #b99559}.date{margin-top:10px;color:#718078;font:12px Arial,sans-serif}.note{max-width:720px;margin:30px auto 0;color:#7b877f;font:10px/1.6 Arial,sans-serif}.seal{margin-top:24px;color:#a58b50;font:700 10px Arial,sans-serif;letter-spacing:2px}@media print{body{padding:0;background:#fff}.certificate{max-width:none;min-height:96vh;outline-offset:-20px;break-inside:avoid}@page{size:landscape;margin:10mm}}
  </style></head><body><main class="certificate"><div class="brand">BLINKITA ACADEMY</div><div class="eyebrow">OFFICIAL LEARNING RECORD</div><h1>${escapeHtml(title)}</h1><p class="subtitle">${escapeHtml(subtitle)}</p><p class="description">${escapeHtml(description)}</p><div class="name">${safeName}</div><p class="description">has successfully met the knowledge assessment requirements for</p><div class="detail">${escapeHtml(detail)}</div><div class="rule"></div><p class="date">Achievement recorded · ${escapeHtml(date)}</p><div class="seal">LEARN · INTEGRATE · APPLY</div><p class="note">This certificate records successful completion of the stated BLINKITA Academy knowledge assessment(s), based on progress stored in the learner's browser. It is not an accredited academic qualification, external professional licence or independent verification of practical competence. Capstone projects and demonstrated competence are assessed separately when a formal review process is available.</p></main><script>window.onload=()=>window.print();</script></body></html>`;
  const popup = window.open("", "_blank");
  if (!popup) {
    window.alert("Please allow pop-ups to print your certificate.");
    return;
  }
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}

export default function AcademyDomainCertificates() {
  const [version, setVersion] = React.useState(0);
  const [learnerName, setLearnerName] = React.useState(() => {
    try { return window.localStorage.getItem(NAME_STORAGE_KEY) || ""; } catch { return ""; }
  });
  const assessments = React.useMemo(() => readAssessments(), [version]);
  const earnedDomains = academyDomains.filter(domain => assessments[domain.id]?.passed === true);
  const masterEarned = earnedDomains.length === academyDomains.length;

  React.useEffect(() => {
    const refresh = () => setVersion(current => current + 1);
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const saveName = value => {
    setLearnerName(value);
    try { window.localStorage.setItem(NAME_STORAGE_KEY, value); } catch { /* Optional display name. */ }
  };

  const printDomain = domain => {
    const result = assessments[domain.id] || {};
    printCertificate({
      learnerName,
      title: "Certificate of Completion",
      subtitle: "DOMAIN KNOWLEDGE ASSESSMENT",
      description: "This certificate recognises successful completion of the BLINKITA Academy domain knowledge assessment.",
      date: formatDate(result.passedAt || result.lastAttemptAt),
      detail: domain.name
    });
  };

  const printMaster = () => {
    const dates = academyDomains.map(domain => assessments[domain.id]?.passedAt || assessments[domain.id]?.lastAttemptAt).filter(Boolean).sort();
    printCertificate({
      learnerName,
      title: "Nine-Domain Knowledge Certificate",
      subtitle: "BLINKITA ACADEMY · INTEGRATED LEARNING",
      description: "This certificate recognises successful completion of the knowledge assessments across all nine BLINKITA learning domains.",
      date: formatDate(dates[dates.length - 1]),
      detail: "BODY · MIND · SOUL · SPIRIT · TIME · LIFE · DIGITAL · BUSINESS · CIRCLE"
    });
  };

  return (
    <section className="academy-domain-certificates" aria-labelledby="academy-domain-certificates-title">
      <div className="academy-domain-certificates-heading">
        <span>YOUR BLINKITA ACADEMY CERTIFICATES</span>
        <h3 id="academy-domain-certificates-title">Knowledge milestones, recognised.</h3>
        <p>Pass a domain knowledge assessment to unlock its certificate. Complete all nine assessments to earn the Nine-Domain Knowledge Certificate.</p>
      </div>
      <label className="academy-domain-certificates-name" htmlFor="academy-domain-certificate-name">
        <strong>NAME ON YOUR CERTIFICATES</strong>
        <input id="academy-domain-certificate-name" type="text" value={learnerName} onChange={event => saveName(event.target.value)} placeholder="Enter the name you want displayed" autoComplete="name" />
      </label>
      <div className="academy-domain-certificates-summary">
        <strong>{earnedDomains.length} / {academyDomains.length}</strong>
        <span>DOMAIN KNOWLEDGE ASSESSMENTS PASSED</span>
      </div>
      <div className="academy-domain-certificates-grid">
        {academyDomains.map(domain => {
          const passed = assessments[domain.id]?.passed === true;
          return (
            <article className={`academy-domain-certificate-card${passed ? " is-earned" : ""}`} key={domain.id}>
              <span>{domain.number} · {domain.name}</span>
              <strong>{passed ? "CERTIFICATE EARNED" : "ASSESSMENT NOT YET PASSED"}</strong>
              <button type="button" disabled={!passed} onClick={() => printDomain(domain)}>PRINT DOMAIN CERTIFICATE</button>
            </article>
          );
        })}
      </div>
      <div className={`academy-domain-master-certificate${masterEarned ? " is-earned" : ""}`}>
        <div>
          <span>THE COMPLETE NINE-DOMAIN MILESTONE</span>
          <h4>Nine-Domain Knowledge Certificate</h4>
          <p>{masterEarned ? "All nine domain knowledge assessments are recorded as passed." : `${academyDomains.length - earnedDomains.length} more domain assessment(s) to pass before this certificate is unlocked.`}</p>
        </div>
        <button type="button" disabled={!masterEarned} onClick={printMaster}>PRINT NINE-DOMAIN CERTIFICATE</button>
      </div>
      <AcademyCapstoneReview learnerName={learnerName} />
      <p className="academy-domain-certificates-note">These certificates recognise knowledge assessment results only. The practical capstone is assessed separately by a human reviewer using the review workspace below. The reviewer must inspect the actual project and record the assessment. This local workflow does not provide secure online submission or central verification. Your learning and review records are stored on this device.</p>
    </section>
  );
}
