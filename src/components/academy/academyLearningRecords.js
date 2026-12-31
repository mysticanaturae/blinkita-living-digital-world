export const ACADEMY_RECORDS_KEY = "blinkita_academy_learning_records_v1";
export const ACADEMY_RECORDS_EVENT = "blinkita-academy-records-change";

export function addAcademyLearningRecord(record) {
  if (typeof window === "undefined") return;
  try {
    const current = JSON.parse(window.localStorage.getItem(ACADEMY_RECORDS_KEY) || "[]");
    const records = Array.isArray(current) ? current : [];
    records.unshift({
      id: `academy-record-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      occurredAt: new Date().toISOString(),
      ...record
    });
    window.localStorage.setItem(ACADEMY_RECORDS_KEY, JSON.stringify(records.slice(0, 500)));
    window.dispatchEvent(new Event(ACADEMY_RECORDS_EVENT));
  } catch {
    // Learning activities remain usable if browser storage is unavailable.
  }
}

export function readAcademyLearningRecords() {
  if (typeof window === "undefined") return [];
  try {
    const records = JSON.parse(window.localStorage.getItem(ACADEMY_RECORDS_KEY) || "[]");
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}
