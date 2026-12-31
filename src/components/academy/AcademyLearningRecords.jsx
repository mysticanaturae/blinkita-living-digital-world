import React from "react";
import { ACADEMY_RECORDS_EVENT, readAcademyLearningRecords } from "./academyLearningRecords";

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

const labels = {
  lesson_completed: "Lesson completed",
  lesson_reopened: "Lesson marked incomplete",
  lesson_reflection: "Personal learning note saved",
  module_assessment: "Module assessment",
  final_assessment: "Final knowledge assessment",
  portfolio_evidence: "Portfolio evidence updated",
  portfolio_rating: "Portfolio self-review updated"
};

export default function AcademyLearningRecords() {
  const [records, setRecords] = React.useState(readAcademyLearningRecords);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    const refresh = () => setRecords(readAcademyLearningRecords());
    window.addEventListener(ACADEMY_RECORDS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ACADEMY_RECORDS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const visible = expanded ? records : records.slice(0, 5);

  return (
    <section className="academy-learning-records" aria-labelledby="academy-learning-records-title">
      <div className="academy-learning-records-heading">
        <span>YOUR PERSONAL LEARNING HISTORY</span>
        <h3 id="academy-learning-records-title">Learning records.</h3>
        <p>A dated record of completed lessons, assessment attempts and portfolio decisions saved on this device.</p>
      </div>
      <div className="academy-learning-records-summary">
        <strong>{records.length}</strong>
        <span>RECORDED LEARNING ACTIVITIES</span>
      </div>
      {records.length ? (
        <ol className="academy-learning-records-list">
          {visible.map(record => (
            <li key={record.id}>
              <span className="academy-learning-record-dot" aria-hidden="true" />
              <div>
                <div className="academy-learning-record-meta"><strong>{labels[record.type] || "Learning activity"}</strong><time dateTime={record.occurredAt}>{formatDate(record.occurredAt)}</time></div>
                <p>{record.title || "Academy learning activity"}</p>
                {record.detail && <small>{record.detail}</small>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="academy-learning-records-empty">
          <strong>Your learning history starts here.</strong>
          <p>When you complete a lesson or submit an assessment, the activity will appear in this record.</p>
        </div>
      )}
      {records.length > 5 && (
        <button type="button" className="academy-learning-records-toggle" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? "SHOW RECENT ACTIVITIES −" : `VIEW ALL ${records.length} ACTIVITIES +`}
        </button>
      )}
      <p className="academy-learning-records-note">Records are stored locally in this browser. They are not yet synchronised to a BLINKITA account or verified by an instructor.</p>
    </section>
  );
}
