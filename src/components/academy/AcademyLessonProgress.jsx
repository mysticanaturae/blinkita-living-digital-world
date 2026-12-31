import React from "react";
import { addAcademyLearningRecord } from "./academyLearningRecords";

export const ACADEMY_LESSON_PROGRESS_KEY = "blinkita_academy_completed_lessons_v1";
export const ACADEMY_PROGRESS_EVENT = "blinkita-academy-progress-change";

function readCompletedLessons() {
  try {
    const value = JSON.parse(window.localStorage.getItem(ACADEMY_LESSON_PROGRESS_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function AcademyLessonProgress({ lessonId, lessonTitle }) {
  const [completed, setCompleted] = React.useState(() => readCompletedLessons().includes(lessonId));

  React.useEffect(() => {
    const refresh = () => setCompleted(readCompletedLessons().includes(lessonId));
    window.addEventListener(ACADEMY_PROGRESS_EVENT, refresh);
    return () => window.removeEventListener(ACADEMY_PROGRESS_EVENT, refresh);
  }, [lessonId]);

  const toggle = () => {
    const current = readCompletedLessons();
    const next = current.includes(lessonId) ? current.filter(id => id !== lessonId) : [...current, lessonId];
    try {
      window.localStorage.setItem(ACADEMY_LESSON_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // Keep the current page usable if browser storage is unavailable.
    }
    setCompleted(next.includes(lessonId));
    window.dispatchEvent(new Event(ACADEMY_PROGRESS_EVENT));
    addAcademyLearningRecord({ type: next.includes(lessonId) ? "lesson_completed" : "lesson_reopened", title: lessonTitle, detail: next.includes(lessonId) ? "Marked as complete." : "Completion status changed back to incomplete." });
  };

  return (
    <section className={"academy-lesson-progress" + (completed ? " is-complete" : "")} aria-label={"Progress for " + lessonTitle}>
      <div>
        <span>{completed ? "LESSON COMPLETED" : "YOUR LEARNING PROGRESS"}</span>
        <strong>{completed ? "You have marked this lesson complete." : "Finished this lesson? Mark it as complete."}</strong>
        <p>Your completion status is saved in this browser and can be changed whenever you revisit the lesson.</p>
      </div>
      <button type="button" onClick={toggle}>{completed ? "MARK AS INCOMPLETE" : "MARK LESSON COMPLETE"}</button>
    </section>
  );
}
