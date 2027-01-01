import test from "node:test";
import assert from "node:assert/strict";
import { buildDailyAttention, TONE_GUIDANCE } from "./DailyAttention.js";

test("daily attention exposes all thirteen tone intentions", () => {
  assert.equal(Object.keys(TONE_GUIDANCE).length, 13);
  assert.match(TONE_GUIDANCE[1].focus, /Begin/);
  assert.match(TONE_GUIDANCE[13].focus, /Complete a cycle/);
});

test("daily attention returns no more than three real projects", () => {
  const date = new Date("2026-12-31T12:00:00");
  const projects = Array.from({ length: 5 }, (_, index) => ({
    id: `project-${index}`,
    title: `Project ${index}`,
    type: "book",
    stage: "idea",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z"
  }));
  const result = buildDailyAttention({ date, projects });
  assert.ok(result.toneNumber >= 1 && result.toneNumber <= 13);
  assert.ok(result.recommendations.length <= 3);
  assert.ok(result.recommendations.every(item => item.project.id));
});

test("completed and archived projects are not recommended", () => {
  const result = buildDailyAttention({
    date: new Date("2026-12-31T12:00:00"),
    projects: [
      { id: "done", title: "Finished", stage: "complete", status: "completed" },
      { id: "archive", title: "Archived", status: "archived" }
    ]
  });
  assert.equal(result.recommendations.length, 0);
});
