import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();

globalThis.localStorage = {
  getItem(key) {
    return values.has(key) ? values.get(key) : null;
  },
  setItem(key, value) {
    values.set(key, String(value));
  },
  removeItem(key) {
    values.delete(key);
  }
};

const { initializeMemoryListener } = await import("../memory/MemoryListener.js");
const { StudioProjects } = await import("./StudioProjects.js");
const { getWorldState } = await import("../state/WorldState.js");

initializeMemoryListener();

test("Studio project lifecycle is recorded in Living Memory without storing manuscript content", () => {
  const project = StudioProjects.create({
    title: "Continuity Test Book",
    type: "book",
    brief: "PRIVATE MANUSCRIPT CONTENT MUST NOT ENTER LIVING MEMORY"
  });

  assert.ok(project?.id);

  let records = getWorldState().memory.events.filter(
    event => event.data?.projectId === project.id
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].type, "studio_project_created");
  assert.equal(records[0].data.title, "Continuity Test Book");
  assert.equal(
    JSON.stringify(records[0]).includes("PRIVATE MANUSCRIPT CONTENT MUST NOT ENTER LIVING MEMORY"),
    false
  );

  const updated = StudioProjects.update(project.id, { stage: "create" });
  assert.equal(updated.stage, "create");

  records = getWorldState().memory.events.filter(
    event => event.data?.projectId === project.id
  );

  assert.equal(records.length, 2);
  assert.equal(records[1].type, "studio_project_updated");
  assert.equal(records[1].data.stage, "create");

  assert.equal(StudioProjects.remove(project.id), true);

  records = getWorldState().memory.events.filter(
    event => event.data?.projectId === project.id
  );

  assert.equal(records.length, 3);
  assert.equal(records[2].type, "studio_project_removed");
});

test("updating a missing Studio project does not create a memory event", () => {
  const before = getWorldState().memory.events.length;
  assert.equal(StudioProjects.update("missing-project", { stage: "create" }), null);
  assert.equal(getWorldState().memory.events.length, before);
});
