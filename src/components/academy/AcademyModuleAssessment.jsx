import React from "react";
import academyModuleQuestionBank from "./academyModuleQuestionBank";
import { addAcademyLearningRecord } from "./academyLearningRecords";

const STORAGE_KEY = "blinkita_academy_module_assessments_v1";
const PROGRESS_EVENT = "blinkita-academy-progress-change";

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createAttempt(moduleKey) {
  return shuffle(academyModuleQuestionBank[moduleKey] || [])
    .slice(0, 4)
    .map(question => {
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

function readSavedResult(moduleKey) {
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return all[moduleKey] || { attempts: 0, bestScore: null, passed: false };
  } catch {
    return { attempts: 0, bestScore: null, passed: false };
  }
}

export default function AcademyModuleAssessment({ moduleKey, moduleTitle }) {
  const [questions, setQuestions] = React.useState(() => createAttempt(moduleKey));
  const [answers, setAnswers] = React.useState({});
  const [result, setResult] = React.useState(null);
  const [saved, setSaved] = React.useState(() => readSavedResult(moduleKey));
  const assessmentId = React.useId();
  const answeredCount = Object.keys(answers).length;
  const passMark = Math.ceil(questions.length * 0.75);
  const score = questions.reduce(
    (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
    0
  );

  const submit = () => {
    if (answeredCount !== questions.length || result) return;
    const passed = score >= passMark;
    const next = {
      attempts: saved.attempts + 1,
      bestScore: Math.max(saved.bestScore ?? 0, score),
      passed: saved.passed || passed,
      lastScore: score,
      lastPassed: passed,
      lastAttemptAt: new Date().toISOString()
    };
    try {
      const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
      all[moduleKey] = next;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      setSaved(next);
      window.dispatchEvent(new Event(PROGRESS_EVENT));
      addAcademyLearningRecord({ type: "module_assessment", title: moduleTitle, detail: `Attempt ${next.attempts}: ${score}/4 correct · ${passed ? "Passed" : "Not passed"}.` });
    } catch {
      setSaved(next);
    }
    setResult({ score, passed });
  };

  const retry = () => {
    setQuestions(createAttempt(moduleKey));
    setAnswers({});
    setResult(null);
  };

  if (!questions.length) return null;

  return (
    <section className="academy-module-assessment" aria-labelledby={`${assessmentId}-title`}>
      <div className="academy-module-assessment-heading">
        <span>MODULE ASSESSMENT · {moduleKey.replace(/-/g, " ").toUpperCase()}</span>
        <h3 id={`${assessmentId}-title`}>Check your understanding</h3>
        <p>Bring together the ideas from <strong>{moduleTitle}</strong>. This assessment draws four questions from a larger module question pool.</p>
      </div>
      <div className="academy-module-assessment-meta">
        <span>4 QUESTIONS</span>
        <span>PASS MARK · 75%</span>
        <span>RETRY AVAILABLE</span>
      </div>
      {saved.attempts > 0 && (
        <div className="academy-module-assessment-history">
          <span>{saved.attempts} {saved.attempts === 1 ? "attempt" : "attempts"} recorded on this device</span>
          <strong>{saved.passed ? "MODULE PASSED" : `BEST SCORE · ${saved.bestScore}/4`}</strong>
        </div>
      )}
      <div className="academy-module-assessment-progress" aria-live="polite">
        <span>{answeredCount} of {questions.length} answered</span>
        <span>{result ? `${result.score} / 4 correct` : "Select one answer for each question"}</span>
      </div>
      {questions.map((question, questionIndex) => (
        <fieldset className="academy-module-assessment-question" key={`${assessmentId}-${questionIndex}`} disabled={!!result}>
          <legend><span>QUESTION {String(questionIndex + 1).padStart(2, "0")}</span>{question.question}</legend>
          <div className="academy-module-assessment-options">
            {question.options.map((option, optionIndex) => (
              <label
                className={`academy-module-assessment-option${result && option.correct ? " is-correct" : ""}${result && answers[questionIndex] === optionIndex && !option.correct ? " is-incorrect" : ""}`}
                key={`${assessmentId}-${questionIndex}-${optionIndex}`}
              >
                <input
                  type="radio"
                  name={`${assessmentId}-question-${questionIndex}`}
                  checked={answers[questionIndex] === optionIndex}
                  onChange={() => setAnswers(current => ({ ...current, [questionIndex]: optionIndex }))}
                />
                <span>{option.label}</span>
                {result && option.correct && <strong>Correct</strong>}
                {result && answers[questionIndex] === optionIndex && !option.correct && <strong>Your answer</strong>}
              </label>
            ))}
          </div>
          {result && <p className="academy-module-assessment-explanation"><strong>Explanation:</strong> {question.explanation}</p>}
        </fieldset>
      ))}
      {!result ? (
        <button type="button" className="academy-module-assessment-submit" disabled={answeredCount !== questions.length} onClick={submit}>
          SUBMIT MODULE ASSESSMENT
        </button>
      ) : (
        <div className={`academy-module-assessment-result${result.passed ? " is-passed" : " is-review"}`} role="status">
          <div>
            <strong>{result.passed ? "Module assessment passed." : "Keep learning and try again."}</strong>
            <p>You scored {result.score} out of 4 ({Math.round((result.score / 4) * 100)}%). {result.passed ? "You reached the 75% pass mark." : "You need at least 3 correct answers out of 4 to pass."}</p>
          </div>
          <button type="button" className="academy-module-assessment-retry" onClick={retry}>TRY ANOTHER VERSION</button>
        </div>
      )}
      <p className="academy-module-assessment-note">Your best result and attempt count are saved in this browser on this device. They are not yet linked to an online account, certificate or mentor assessment.</p>
    </section>
  );
}
