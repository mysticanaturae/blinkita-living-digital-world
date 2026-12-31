import React from "react";
import academyQuestionBank from "./academyQuestionBank";

function pickQuestions(lessonId) {
  const shuffled = [...(academyQuestionBank[lessonId] || [])];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, Math.min(2, shuffled.length));
}

export default function AcademyKnowledgeCheck({ lessonId }) {
  const [questions, setQuestions] = React.useState(() => pickQuestions(lessonId));
  const [answers, setAnswers] = React.useState({});
  const [submitted, setSubmitted] = React.useState(false);
  const quizId = React.useId();
  const answeredCount = Object.keys(answers).length;
  const score = questions.reduce(
    (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
    0
  );

  const retry = () => {
    setQuestions(pickQuestions(lessonId));
    setAnswers({});
    setSubmitted(false);
  };

  if (!questions.length) return null;

  return (
    <section className="academy-knowledge-check" aria-labelledby={`${quizId}-title`}>
      <div className="academy-knowledge-check-heading">
        <span>TEST YOUR KNOWLEDGE</span>
        <h3 id={`${quizId}-title`}>A quick knowledge check</h3>
        <p>Answer both questions to review the key ideas from this lesson. Each attempt draws from a small question pool.</p>
      </div>
      <div className="academy-knowledge-check-progress" aria-live="polite">
        <span>{answeredCount} of {questions.length} answered</span>
        <span>{submitted ? `${score} / ${questions.length} correct` : "Choose one answer for each question"}</span>
      </div>
      {questions.map((question, questionIndex) => (
        <fieldset className="academy-knowledge-question" key={`${quizId}-${questionIndex}`} disabled={submitted}>
          <legend><span>QUESTION {String(questionIndex + 1).padStart(2, "0")}</span>{question.question}</legend>
          <div className="academy-knowledge-options">
            {question.options.map((option, optionIndex) => (
              <label
                className={`academy-knowledge-option${submitted && optionIndex === question.correctIndex ? " is-correct" : ""}${submitted && answers[questionIndex] === optionIndex && optionIndex !== question.correctIndex ? " is-incorrect" : ""}`}
                key={`${quizId}-${questionIndex}-${optionIndex}`}
              >
                <input
                  type="radio"
                  name={`${quizId}-question-${questionIndex}`}
                  value={optionIndex}
                  checked={answers[questionIndex] === optionIndex}
                  onChange={() => setAnswers(current => ({ ...current, [questionIndex]: optionIndex }))}
                />
                <span>{option}</span>
                {submitted && optionIndex === question.correctIndex && <strong className="academy-knowledge-answer-mark">Correct answer</strong>}
                {submitted && answers[questionIndex] === optionIndex && optionIndex !== question.correctIndex && <strong className="academy-knowledge-answer-mark">Your answer</strong>}
              </label>
            ))}
          </div>
          {submitted && (
            <p className="academy-knowledge-explanation">
              <strong>Why:</strong> {question.explanation}
            </p>
          )}
        </fieldset>
      ))}
      {!submitted ? (
        <button
          type="button"
          className="academy-knowledge-submit"
          disabled={answeredCount !== questions.length}
          onClick={() => setSubmitted(true)}
        >
          CHECK MY ANSWERS
        </button>
      ) : (
        <div className={`academy-knowledge-result${score === questions.length ? " is-strong" : ""}`} role="status">
          <div>
            <strong>{score === questions.length ? "Excellent understanding." : score === 1 ? "Good start. Review the explanation." : "Take another look at this lesson."}</strong>
            <p>You answered {score} of {questions.length} questions correctly. This is a learning check, not a graded or certified assessment.</p>
          </div>
          <button type="button" className="academy-knowledge-retry" onClick={retry}>TRY ANOTHER VERSION</button>
        </div>
      )}
      <p className="academy-knowledge-note">Your answers are used for this on-screen check only. Quiz history and module-level progress are not yet saved to an account.</p>
    </section>
  );
}
