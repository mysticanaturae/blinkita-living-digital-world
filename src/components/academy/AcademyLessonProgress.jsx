import React from "react";
import { addAcademyLearningRecord } from "./academyLearningRecords";

export const ACADEMY_LESSON_PROGRESS_KEY = "blinkita_academy_completed_lessons_v1";
export const ACADEMY_PROGRESS_EVENT = "blinkita-academy-progress-change";
const ACADEMY_NOTES_KEY = "blinkita_academy_lesson_notes_v1";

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
  const [note, setNote] = React.useState(() => {
    try { return JSON.parse(window.localStorage.getItem(ACADEMY_NOTES_KEY) || "{}")[lessonId] || ""; } catch { return ""; }
  });
  const [noteSaved, setNoteSaved] = React.useState(false);

  React.useEffect(() => {
    const refresh = () => setCompleted(readCompletedLessons().includes(lessonId));
    window.addEventListener(ACADEMY_PROGRESS_EVENT, refresh);
    return () => window.removeEventListener(ACADEMY_PROGRESS_EVENT, refresh);
  }, [lessonId]);

  const saveNote = () => {
    try {
      const allNotes = JSON.parse(window.localStorage.getItem(ACADEMY_NOTES_KEY) || "{}");
      allNotes[lessonId] = note;
      window.localStorage.setItem(ACADEMY_NOTES_KEY, JSON.stringify(allNotes));
      setNoteSaved(true);
      addAcademyLearningRecord({ type: "lesson_reflection", title: lessonTitle, detail: note.trim() ? note.trim().slice(0, 180) : "Personal learning note cleared." });
    } catch {
      setNoteSaved(false);
    }
  };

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
      <details className="academy-lesson-reflection">
        <summary>{note ? "EDIT YOUR LEARNING NOTE" : "ADD A PERSONAL LEARNING NOTE"} <span aria-hidden="true">+</span></summary>
        <label>What stood out, what changed in your understanding, or what would you like to explore next?
          <textarea value={note} onChange={event => { setNote(event.target.value); setNoteSaved(false); }} rows={3} placeholder="Write a note for your future self..." />
        </label>
        <button type="button" onClick={saveNote}>SAVE LEARNING NOTE</button>
        {noteSaved && <small role="status">Your note is saved in this browser.</small>}
      </details>
    </section>
  );
}
