import React from "react";
import academyFinalAssessmentBank from "./academyFinalAssessmentBank";
import { addAcademyLearningRecord } from "./academyLearningRecords";

const STORAGE_KEY = "blinkita_academy_final_program_v1";
const PROGRESS_EVENT = "blinkita-academy-progress-change";
const deliverables = [
  "The Idea",
  "The People & Purpose",
  "The Creative Brief",
  "The Structure",
  "The First Version",
  "The Review",
  "The Next Step"
];
const criteria = [
  "Purpose & audience",
  "Creative direction",
  "Structure & feasibility",
  "First version",
  "Review & improvement",
  "Responsible next step"
];
const levels = [
  { value: "not-yet-evident", label: "Not yet evident", score: 0 },
  { value: "developing", label: "Developing", score: 1 },
  { value: "demonstrated", label: "Demonstrated", score: 2 },
  { value: "thoughtfully-developed", label: "Thoughtfully developed", score: 3 }
];

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createAttempt() {
  return shuffle(academyFinalAssessmentBank).slice(0, 8).map(question => {
    const options = shuffle(question.options.map((label, index) => ({
      label,
      correct: index === question.correctIndex
    })));
    return {
      question: question.question,
      explanation: question.explanation,
      options,
      correctIndex: options.findIndex(option => option.correct)
    };
  });
}

function readProgress() {
  const empty = { attempts: 0, bestScore: null, quizPassed: false, deliverables: [], evidenceNotes: {}, ratings: {} };
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    return stored && typeof stored === "object" ? { ...empty, ...stored } : empty;
  } catch {
    return empty;
  }
}

function persistProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  } catch {
    // Keep the current session usable if browser storage is unavailable.
  }
}

export default function AcademyFinalAssessment() {
  const [progress, setProgress] = React.useState(readProgress);
  const [questions, setQuestions] = React.useState(createAttempt);
  const [answers, setAnswers] = React.useState({});
  const [result, setResult] = React.useState(null);
  const assessmentId = React.useId();
  const answeredCount = Object.keys(answers).length;
  const score = questions.reduce(
    (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
    0
  );
  const quizPassed = progress.quizPassed || result?.passed === true;
  const allDeliverablesPresent = deliverables.every((_, index) => progress.deliverables.includes(index));
  const allCriteriaDemonstrated = criteria.every(name => {
    const selected = levels.find(level => level.value === progress.ratings[name]);
    return selected && selected.score >= 2;
  });
  const programReady = quizPassed && allDeliverablesPresent && allCriteriaDemonstrated;

  const updateProgress = patch => {
    setProgress(current => {
      const next = { ...current, ...patch };
      persistProgress(next);
      return next;
    });
  };

  const toggleDeliverable = index => {
    const next = progress.deliverables.includes(index)
      ? progress.deliverables.filter(item => item !== index)
      : [...progress.deliverables, index];
    updateProgress({ deliverables: next });
    addAcademyLearningRecord({ type: "portfolio_evidence", title: deliverables[index], detail: next.includes(index) ? "Portfolio evidence marked as prepared." : "Portfolio evidence confirmation removed." });
  };

  const submitQuiz = () => {
    if (answeredCount !== questions.length || result) return;
    const passed = score >= 6;
    const next = {
      ...progress,
      attempts: progress.attempts + 1,
      bestScore: Math.max(progress.bestScore ?? 0, score),
      quizPassed: progress.quizPassed || passed,
      lastScore: score,
      lastPassed: passed,
      lastAttemptAt: new Date().toISOString()
    };
    setProgress(next);
    persistProgress(next);
    window.dispatchEvent(new Event(PROGRESS_EVENT));
    addAcademyLearningRecord({ type: "final_assessment", title: "From Idea to Creation", detail: `Attempt ${next.attempts}: ${score}/8 correct · ${passed ? "Passed" : "Not passed"}.` });
    setResult({ score, passed });
  };

  const retry = () => {
    setQuestions(createAttempt());
    setAnswers({});
    setResult(null);
  };

  return (
    <section className="academy-final-assessment" aria-labelledby={`${assessmentId}-title`}>
      <div className="academy-final-assessment-heading">
        <span>FINAL PROGRAM ASSESSMENT · FROM IDEA TO CREATION</span>
        <h3 id={`${assessmentId}-title`}>Bring your learning into one complete project.</h3>
        <p>This final review combines an integrated knowledge assessment with a self-review of your Creation Portfolio. You can work through the two parts at your own pace.</p>
      </div>

      <div className="academy-final-assessment-part">
        <div className="academy-final-part-heading">
          <span>PART 01</span>
          <div><h4>Integrated knowledge assessment</h4><p>Eight questions drawn from the three modules.</p></div>
        </div>
        <div className="academy-final-assessment-meta">
          <span>8 QUESTIONS</span><span>PASS MARK · 75%</span><span>6 OF 8 CORRECT</span>
        </div>
        {progress.attempts > 0 && (
          <div className="academy-final-assessment-history">
            <span>{progress.attempts} {progress.attempts === 1 ? "attempt" : "attempts"} saved on this device</span>
            <strong>{progress.quizPassed ? "KNOWLEDGE ASSESSMENT PASSED" : `BEST SCORE · ${progress.bestScore}/8`}</strong>
          </div>
        )}
        <div className="academy-final-assessment-progress" aria-live="polite">
          <span>{answeredCount} of 8 answered</span><span>{result ? `${result.score}/8 correct` : "Choose one answer for each question"}</span>
        </div>
        {questions.map((question, questionIndex) => (
          <fieldset className="academy-final-assessment-question" key={`${assessmentId}-q-${questionIndex}`} disabled={!!result}>
            <legend><span>QUESTION {String(questionIndex + 1).padStart(2, "0")}</span>{question.question}</legend>
            <div className="academy-final-assessment-options">
              {question.options.map((option, optionIndex) => (
                <label className={`academy-final-assessment-option${result && option.correct ? " is-correct" : ""}${result && answers[questionIndex] === optionIndex && !option.correct ? " is-incorrect" : ""}`} key={`${assessmentId}-q-${questionIndex}-o-${optionIndex}`}>
                  <input type="radio" name={`${assessmentId}-q-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers(current => ({ ...current, [questionIndex]: optionIndex }))} />
                  <span>{option.label}</span>
                  {result && option.correct && <strong>Correct</strong>}
                  {result && answers[questionIndex] === optionIndex && !option.correct && <strong>Your answer</strong>}
                </label>
              ))}
            </div>
            {result && <p className="academy-final-assessment-explanation"><strong>Explanation:</strong> {question.explanation}</p>}
          </fieldset>
        ))}
        {!result ? (
          <button type="button" className="academy-final-assessment-submit" disabled={answeredCount !== 8} onClick={submitQuiz}>SUBMIT FINAL KNOWLEDGE ASSESSMENT</button>
        ) : (
          <div className={`academy-final-assessment-result${result.passed ? " is-passed" : " is-review"}`} role="status">
            <div><strong>{result.passed ? "Knowledge assessment passed." : "Review the explanations and try again."}</strong><p>You scored {result.score} of 8 ({Math.round(result.score / 8 * 100)}%). {result.passed ? "You have met the 75% knowledge threshold." : "You need at least 6 correct answers to pass."}</p></div>
            <button type="button" className="academy-final-assessment-retry" onClick={retry}>TRY ANOTHER VERSION</button>
          </div>
        )}
      </div>

      <div className="academy-final-assessment-part">
        <div className="academy-final-part-heading">
          <span>PART 02</span>
          <div><h4>Creation Portfolio review</h4><p>Confirm that each piece of evidence exists and assess it against the six program criteria.</p></div>
        </div>
        <div className="academy-final-portfolio-checklist">
          {deliverables.map((name, index) => (
            <div className="academy-final-deliverable" key={name}>
              <label htmlFor={`${assessmentId}-deliverable-${index}`}>
                <input id={`${assessmentId}-deliverable-${index}`} type="checkbox" checked={progress.deliverables.includes(index)} onChange={() => toggleDeliverable(index)} />
                <span><strong>{String(index + 1).padStart(2, "0")} · {name}</strong><small>I have prepared this portfolio evidence.</small></span>
              </label>
              <input
                className="academy-final-evidence-note"
                type="text"
                value={progress.evidenceNotes[index] || ""}
                placeholder="Evidence note or file name (optional)"
                aria-label={`Evidence note for ${name}`}
                onChange={event => updateProgress({ evidenceNotes: { ...progress.evidenceNotes, [index]: event.target.value } })}
              />
            </div>
          ))}
        </div>
        <div className="academy-final-rubric-review">
          <h4>Self-review against the six criteria</h4>
          <p>Select the level that best describes the evidence currently in your portfolio. Every criterion should reach at least Demonstrated for program completion.</p>
          {criteria.map(name => (
            <label className="academy-final-rubric-row" key={name}>
              <span>{name}</span>
              <select value={progress.ratings[name] || ""} onChange={event => { updateProgress({ ratings: { ...progress.ratings, [name]: event.target.value } }); addAcademyLearningRecord({ type: "portfolio_rating", title: name, detail: `Self-review level: ${levels.find(level => level.value === event.target.value)?.label || "Not selected"}.` }); }}>
                <option value="">Choose a level</option>
                {levels.map(level => <option value={level.value} key={level.value}>{level.label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className={`academy-final-completion-status${programReady ? " is-complete" : ""}`} role="status">
          <strong>{programReady ? "Your self-review meets the program completion standard." : "Your final program review is still in progress."}</strong>
          <p>Knowledge assessment: {quizPassed ? "passed" : "not yet passed"} · Portfolio evidence: {progress.deliverables.length}/7 confirmed · Review criteria: {criteria.filter(name => { const level = levels.find(item => item.value === progress.ratings[name]); return level && level.score >= 2; }).length}/6 at Demonstrated or above.</p>
          {programReady && <p>You have confirmed that all required portfolio evidence is present and self-reviewed. This is a self-assessed learning milestone, not an externally verified certificate.</p>}
        </div>
      </div>

      <div className="academy-final-assessment-footer">
        <strong>Your progress is saved in this browser.</strong>
        <p>Your quiz history, portfolio checklist and self-review selections are stored on this device. They are not yet synchronised with an online account, reviewed by a mentor or independently graded.</p>
      </div>
    </section>
  );
}
