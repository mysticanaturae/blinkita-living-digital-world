import React from "react";
import academyCurriculum from "./academyCurriculum";
import { ACADEMY_LESSON_PROGRESS_KEY } from "./AcademyLessonProgress";

const MODULE_STORAGE_KEY = "blinkita_academy_module_assessments_v1";
const FINAL_STORAGE_KEY = "blinkita_academy_final_program_v1";
const NAME_STORAGE_KEY = "blinkita_academy_achievement_name_v1";
const PROGRESS_EVENT = "blinkita-academy-progress-change";

function readJson(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function buildAchievements(lessonLinks) {
  const completed = new Set(readJson(ACADEMY_LESSON_PROGRESS_KEY, []));
  const modules = readJson(MODULE_STORAGE_KEY, {});
  const final = readJson(FINAL_STORAGE_KEY, {});
  return academyCurriculum.map(program => {
    const lessons = program.modules.flatMap(module => module.lessons);
    const mapped = lessons.map(title => lessonLinks[title]).filter(Boolean);
    const lessonsDone = mapped.filter(id => completed.has(id)).length;
    const passedModules = program.modules.filter((_, index) => modules[program.id + "-" + index]?.passed).length;
    const lessonsComplete = mapped.length === lessons.length && lessonsDone === lessons.length;
    const modulesComplete = passedModules === program.modules.length;
    const capstoneComplete = program.id !== "idea-to-creation" || (
      final.quizPassed === true &&
      Array.isArray(final.deliverables) && final.deliverables.length === 7 &&
      ["Purpose & audience", "Creative direction", "Structure & feasibility", "First version", "Review & improvement", "Responsible next step"]
        .every(name => ["demonstrated", "thoughtfully-developed"].includes(final.ratings?.[name]))
    );
    return {
      ...program,
      lessonsDone,
      lessonsTotal: lessons.length,
      passedModules,
      modulesTotal: program.modules.length,
      earned: lessonsComplete && modulesComplete && capstoneComplete,
      capstoneComplete
    };
  });
}

function printAchievement(program, learnerName) {
  const safeName = learnerName.trim() || "Learner";
  const date = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(new Date());
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>BLINKITA Academy · Learning Achievement Record</title><style>
    *{box-sizing:border-box}body{margin:0;padding:36px;background:#f4f1e8;color:#24483e;font-family:Georgia,serif}
    .sheet{max-width:900px;min-height:620px;margin:auto;padding:58px;border:1px solid #b99559;background:#fffefa;text-align:center;outline:8px solid #e9e3d5;outline-offset:-18px}
    .brand{font:700 12px Arial,sans-serif;letter-spacing:5px;color:#a77a36}.eyebrow{margin-top:62px;font:700 11px Arial,sans-serif;letter-spacing:3px;color:#688276}
    h1{margin:18px 0;font-size:38px;font-weight:400;color:#1e5145}.name{margin:28px 0 12px;font-size:34px;color:#a77a36}
    .program{max-width:650px;margin:20px auto;font-size:24px;line-height:1.35}.copy{max-width:620px;margin:18px auto;font:15px/1.7 Arial,sans-serif;color:#61756b}
    .date{margin-top:48px;font:12px Arial,sans-serif;color:#61756b}.rule{width:180px;margin:26px auto;border-top:1px solid #b99559}
    .note{max-width:650px;margin:32px auto 0;font:10px/1.6 Arial,sans-serif;color:#7a877f}
    @media print{body{padding:0;background:white}.sheet{max-width:none;min-height:95vh;outline-offset:-18px;break-inside:avoid}}
  </style></head><body><main class="sheet"><div class="brand">BLINKITA ACADEMY™</div><div class="eyebrow">PERSONAL LEARNING ACHIEVEMENT RECORD</div><h1>Learning milestone</h1><p class="copy">This record recognises the learning progress documented by</p><div class="name">${safeName.replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]))}</div><p class="copy">for completing the learning requirements recorded for</p><div class="program">${program.title}</div><div class="rule"></div><p class="copy">${program.lessonsTotal} lessons marked complete · ${program.modulesTotal} module assessments passed</p><p class="date">Recorded on ${date}</p><p class="note">This is a personal learning achievement record generated from progress stored in the learner's browser. It is not an accredited qualification, externally verified certificate or independent assessment of submitted work.</p></main><script>window.onload=()=>window.print();</script></body></html>`;
  const popup = window.open("", "_blank", "noopener,noreferrer");
  if (!popup) {
    window.alert("Please allow pop-ups to print your learning achievement record.");
    return;
  }
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}

export default function AcademyAchievements({ lessonLinks = {} }) {
  const [version, setVersion] = React.useState(0);
  const [learnerName, setLearnerName] = React.useState(() => {
    try { return window.localStorage.getItem(NAME_STORAGE_KEY) || ""; } catch { return ""; }
  });
  const achievements = React.useMemo(() => buildAchievements(lessonLinks), [lessonLinks, version]);
  const earnedCount = achievements.filter(item => item.earned).length;

  React.useEffect(() => {
    const refresh = () => setVersion(value => value + 1);
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const saveName = value => {
    setLearnerName(value);
    try { window.localStorage.setItem(NAME_STORAGE_KEY, value); } catch { /* optional display name */ }
  };

  return (
    <section className="academy-achievements" aria-labelledby="academy-achievements-title">
      <div className="academy-achievements-heading">
        <span>YOUR LEARNING MILESTONES</span>
        <h3 id="academy-achievements-title">Achievements &amp; learning records.</h3>
        <p>Each achievement is unlocked through documented lesson progress and passed module assessments. The practical program also requires its final portfolio self-review.</p>
      </div>
      <div className="academy-achievements-summary">
        <strong>{earnedCount} / {achievements.length}</strong>
        <span>PROGRAM ACHIEVEMENTS EARNED</span>
      </div>
      <div className="academy-achievements-grid">
        {achievements.map((item, index) => (
          <article className={`academy-achievement-card${item.earned ? " is-earned" : ""}`} key={item.id}>
            <div className="academy-achievement-topline"><span>ACHIEVEMENT 0{index + 1}</span><strong>{item.earned ? "EARNED" : "IN PROGRESS"}</strong></div>
            <h4>{item.title}</h4>
            <p>{item.subtitle}</p>
            <div className="academy-achievement-progress"><span style={{ width: (item.lessonsTotal ? item.lessonsDone / item.lessonsTotal * 100 : 0) + "%" }} /></div>
            <div className="academy-achievement-stats"><span>{item.lessonsDone}/{item.lessonsTotal} lessons</span><span>{item.passedModules}/{item.modulesTotal} modules passed</span></div>
            {item.id === "idea-to-creation" && <small className="academy-achievement-capstone">{item.capstoneComplete ? "Final portfolio review complete" : "Final portfolio review still required"}</small>}
            {item.earned ? (
              <button type="button" onClick={() => printAchievement(item, learnerName)}>PRINT LEARNING RECORD</button>
            ) : (
              <small className="academy-achievement-requirement">Complete every mapped lesson and pass every module assessment{item.id === "idea-to-creation" ? ", then complete the final portfolio review." : "."}</small>
            )}
          </article>
        ))}
      </div>
      <div className="academy-achievement-print-details">
        <label htmlFor="academy-achievement-name">Name to display on your printable record (optional)</label>
        <input id="academy-achievement-name" type="text" value={learnerName} onChange={event => saveName(event.target.value)} placeholder="Enter your preferred name" autoComplete="name" />
        <p>Printable records are generated only after the relevant learning requirements are met. They document browser-recorded progress and do not represent accredited qualifications or external verification.</p>
      </div>
    </section>
  );
}
