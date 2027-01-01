import React from "react";
import academyCurriculum from "./academyCurriculum";
import { ACADEMY_LESSON_PROGRESS_KEY, ACADEMY_PROGRESS_EVENT } from "./AcademyLessonProgress";
import AcademyLearningRecords from "./AcademyLearningRecords";
import AcademyAchievements from "./AcademyAchievements";

const MODULE_STORAGE_KEY = "blinkita_academy_module_assessments_v1";
const FINAL_STORAGE_KEY = "blinkita_academy_final_program_v1";

function readJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function readDashboardData() {
  const completed = readJson(ACADEMY_LESSON_PROGRESS_KEY, []);
  const modules = readJson(MODULE_STORAGE_KEY, {});
  const final = readJson(FINAL_STORAGE_KEY, {});
  return {
    completedLessons: Array.isArray(completed) ? completed : [],
    moduleResults: modules && typeof modules === "object" ? modules : {},
    finalResult: final && typeof final === "object" ? final : {}
  };
}

export default function AcademyProgressDashboard({ lessonLinks = {} }) {
  const [data, setData] = React.useState(readDashboardData);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    const refresh = () => setData(readDashboardData());
    window.addEventListener(ACADEMY_PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ACADEMY_PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const allLessons = academyCurriculum.flatMap(program =>
    program.modules.flatMap((module, moduleIndex) =>
      module.lessons.map(title => ({
        title,
        programId: program.id,
        programTitle: program.title,
        moduleTitle: module.title,
        moduleKey: program.id + "-" + moduleIndex,
        articleId: lessonLinks[title] || null
      }))
    )
  );
  const publishedLessons = allLessons.filter(lesson => lesson.articleId);
  const completedSet = new Set(data.completedLessons);
  const totalLessons = publishedLessons.length;
  const completedCount = publishedLessons.filter(lesson => completedSet.has(lesson.articleId)).length;
  const totalModules = academyCurriculum.reduce((sum, program) => sum + program.modules.length, 0);
  const passedModules = Object.values(data.moduleResults).filter(item => item && item.passed).length;
  const nextLesson = publishedLessons.find(lesson => !completedSet.has(lesson.articleId));
  const finalPassed = data.finalResult.quizPassed === true;
  const finalAssessmentStatus = finalPassed ? "PASSED" : data.finalResult.attempts > 0 ? "IN PROGRESS" : "NOT STARTED";
  const finalPortfolioItems = Array.isArray(data.finalResult.deliverables) ? data.finalResult.deliverables.length : 0;
  const finalCriteria = data.finalResult.ratings && typeof data.finalResult.ratings === "object"
    ? Object.values(data.finalResult.ratings).filter(value => value === "demonstrated" || value === "thoughtfully-developed").length
    : 0;
  const percent = totalLessons ? Math.round(completedCount / totalLessons * 100) : 0;

  return (
    <section className="academy-progress-dashboard" aria-labelledby="academy-progress-title">
      <div className="academy-progress-dashboard-heading">
        <div>
          <span>YOUR ACADEMY JOURNEY</span>
          <h2 id="academy-progress-title">Your learning progress.</h2>
          <p>A clear view of the lessons you have completed, the assessments you have passed and the next step in your learning.</p>
        </div>
        <div className="academy-progress-overall">
          <strong>{percent}%</strong>
          <span>LESSONS COMPLETED</span>
        </div>
      </div>

      <div className="academy-progress-stats">
        <div><strong>{completedCount}<small> / {totalLessons}</small></strong><span>LESSONS COMPLETED</span></div>
        <div><strong>{passedModules}<small> / {totalModules}</small></strong><span>MODULE ASSESSMENTS PASSED</span></div>
        <div><strong>{finalAssessmentStatus}</strong><span>FINAL KNOWLEDGE ASSESSMENT</span></div>
      </div>

      <p className="academy-progress-note">Progress totals include only lessons with published articles. Planned chapters marked Coming Soon are not included.</p>

      <div className="academy-progress-bar" role="progressbar" aria-label="Academy lesson completion" aria-valuemin="0" aria-valuemax={totalLessons} aria-valuenow={completedCount}>
        <span style={{ width: percent + "%" }} />
      </div>

      <div className="academy-progress-programs">
        {academyCurriculum.map(program => {
          const programLessons = publishedLessons.filter(lesson => lesson.programId === program.id);
          const programDone = programLessons.filter(lesson => lesson.articleId && completedSet.has(lesson.articleId)).length;
          const programPercent = programLessons.length ? Math.round(programDone / programLessons.length * 100) : 0;
          const programModules = program.modules.filter((module, index) => data.moduleResults[program.id + "-" + index]?.passed).length;
          return (
            <div className="academy-progress-program" key={program.id}>
              <div><span>{program.number} · {program.title}</span><strong>{programDone}/{programLessons.length}</strong></div>
              <div className="academy-progress-program-bar"><span style={{ width: programPercent + "%" }} /></div>
              <small>{programModules} of {program.modules.length} module assessments passed</small>
            </div>
          );
        })}
      </div>

      <div className="academy-progress-next">
        <div>
          <span>YOUR NEXT STEP</span>
          <strong>{nextLesson ? nextLesson.title : "You have marked every mapped lesson complete."}</strong>
          <p>{nextLesson ? nextLesson.programTitle + " · " + nextLesson.moduleTitle : "You can revisit any lesson or review your assessment results."}</p>
        </div>
        {nextLesson?.articleId ? (
          <a href={"#" + nextLesson.articleId}>CONTINUE LEARNING <span aria-hidden="true">→</span></a>
        ) : (
          <a href="#academy-curriculum-title">EXPLORE CURRICULUM <span aria-hidden="true">→</span></a>
        )}
      </div>

      <button className="academy-progress-details-toggle" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? "HIDE PROGRAM DETAILS −" : "VIEW PROGRAM DETAILS +"}
      </button>
      <AcademyLearningRecords />
      <AcademyAchievements lessonLinks={lessonLinks} />

      {expanded && (
        <div className="academy-progress-details">
          <div><span>FINAL PORTFOLIO EVIDENCE</span><strong>{finalPortfolioItems} / 7 confirmed</strong></div>
          <div><span>PORTFOLIO CRITERIA AT DEMONSTRATED OR ABOVE</span><strong>{finalCriteria} / 6</strong></div>
          <p>Lesson completion is marked manually by you. Module and final assessment results are recorded in this browser. The dashboard does not yet represent an account-wide record or externally verified qualification.</p>
        </div>
      )}
    </section>
  );
}
