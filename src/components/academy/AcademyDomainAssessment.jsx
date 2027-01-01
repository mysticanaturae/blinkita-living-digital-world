import React from "react";
import academyDomainQuestionBank from "./academyDomainQuestionBank";
import { addAcademyLearningRecord } from "./academyLearningRecords";

const STORAGE_KEY = "blinkita_academy_domain_assessments_v1";
const PROGRESS_EVENT = "blinkita-academy-progress-change";
const QUESTION_COUNT = 5;
const PASS_RATE = 0.75;

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createAttempt(domainId) {
  return shuffle(academyDomainQuestionBank[domainId] || [])
    .slice(0, QUESTION_COUNT)
    .map(item => {
      const options = shuffle(item.options.map((label, index) => ({
        label,
        correct: index === item.correctIndex
      })));
      return {
        question: item.question,
        explanation: item.explanation,
        options,
        correctIndex: options.findIndex(option => option.correct)
      };
    });
}

function emptyResult() {
  return { attempts: 0, bestScore: null, passed: false };
}

function readSavedResult(domainId) {
  if (typeof window === "undefined") return emptyResult();
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...emptyResult(), ...(all[domainId] || {}) };
  } catch {
    return emptyResult();
  }
}

export default function AcademyDomainAssessment({ domainId, domainTitle }) {
  const [questions, setQuestions] = React.useState(() => createAttempt(domainId));
  const [answers, setAnswers] = React.useState({});
  const [result, setResult] = React.useState(null);
  const [saved, setSaved] = React.useState(() => readSavedResult(domainId));
  const assessmentId = React.useId();
  const answeredCount = Object.keys(answers).length;
  const passMark = Math.ceil(questions.length * PASS_RATE);
  const score = questions.reduce(
    (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
    0
  );

  const submit = () => {
    if (answeredCount !== questions.length || result) return;
    const passed = score >= passMark;
    const attemptedAt = new Date().toISOString();
    const next = {
      attempts: saved.attempts + 1,
      bestScore: Math.max(saved.bestScore ?? 0, score),
      passed: saved.passed || passed,
      passedAt: saved.passedAt || (passed ? attemptedAt : null),
      lastScore: score,
      lastPassed: passed,
      lastAttemptAt: attemptedAt
    };
    try {
      const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
      all[domainId] = next;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      setSaved(next);
      window.dispatchEvent(new Event(PROGRESS_EVENT));
    } catch {
      setSaved(next);
    }
    addAcademyLearningRecord({
      type: "domain_assessment",
      title: domainTitle,
      detail: `Attempt ${next.attempts}: ${score}/${questions.length} correct · ${passed ? "Passed" : "Not passed"}.`
    });
    setResult({ score, passed });
  };

  const retry = () => {
    setQuestions(createAttempt(domainId));
    setAnswers({});
    setResult(null);
  };

  if (!questions.length) return null;

  return (
    <section className="academy-domain-assessment" aria-labelledby={`${assessmentId}-title`}>
      <div className="academy-domain-assessment-heading">
        <span>DOMAIN KNOWLEDGE ASSESSMENT</span>
        <h4 id={`${assessmentId}-title`}>Check your understanding</h4>
        <p>Answer five questions about {domainTitle}. Questions and answer choices are shuffled for each attempt.</p>
      </div>
      <div className="academy-domain-assessment-meta">
        <span>5 QUESTIONS</span>
        <span>PASS MARK · 75%</span>
        <span>4 OF 5 TO PASS</span>
      </div>
      {saved.attempts > 0 && (
        <div className="academy-domain-assessment-history">
          <span>{saved.attempts} {saved.attempts === 1 ? "attempt" : "attempts"} saved on this device</span>
          <strong>{saved.passed ? "KNOWLEDGE ASSESSMENT PASSED" : `BEST SCORE · ${saved.bestScore}/5`}</strong>
        </div>
      )}
      <div className="academy-domain-assessment-progress" aria-live="polite">
        <span>{answeredCount} of {questions.length} answered</span>
        <span>{result ? `${result.score} / ${questions.length} correct` : "Select one answer for each question"}</span>
      </div>
      {questions.map((question, questionIndex) => (
        <fieldset className="academy-domain-assessment-question" key={`${assessmentId}-${questionIndex}`} disabled={!!result}>
          <legend><span>QUESTION {String(questionIndex + 1).padStart(2, "0")}</span>{question.question}</legend>
          <div className="academy-domain-assessment-options">
            {question.options.map((option, optionIndex) => (
              <label
                className={`academy-domain-assessment-option${result && option.correct ? " is-correct" : ""}${result && answers[questionIndex] === optionIndex && !option.correct ? " is-incorrect" : ""}`}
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
          {result && <p className="academy-domain-assessment-explanation"><strong>Explanation:</strong> {question.explanation}</p>}
        </fieldset>
      ))}
      {!result ? (
        <button type="button" className="academy-domain-assessment-submit" disabled={answeredCount !== questions.length} onClick={submit}>
          SUBMIT DOMAIN ASSESSMENT
        </button>
      ) : (
        <div className={`academy-domain-assessment-result${result.passed ? " is-passed" : " is-review"}`} role="status">
          <div>
            <strong>{result.passed ? "Domain knowledge assessment passed." : "Review the explanations and try again."}</strong>
            <p>You scored {result.score} out of {questions.length} ({Math.round(result.score / questions.length * 100)}%). {result.passed ? "You reached the 75% knowledge threshold." : `You need at least ${passMark} correct answers to pass.`}</p>
          </div>
          <button type="button" className="academy-domain-assessment-retry" onClick={retry}>TRY ANOTHER VERSION</button>
        </div>
      )}
      <p className="academy-domain-assessment-note">Your attempt history is saved in this browser on this device. Passing this knowledge assessment records a learning milestone; it does not by itself award a competence certificate. The final project still requires review.</p>
    </section>
  );
}
