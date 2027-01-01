import test from "node:test";
import assert from "node:assert/strict";
import { createProjectSnapshot, estimateSnapshotBytes } from "./StudioVersionHistory.js";

test("project snapshots preserve creative content and exclude transient history", () => {
  const project = {
    id: "project-1",
    title: "A Living Book",
    type: "book",
    brief: "A test manuscript",
    stage: "create",
    sourceArchive: { assetId: "source-1", name: "original.pdf" },
    book: { chapters: [{ id: "chapter-1", title: "Opening", draft: "Original text" }] },
    history: [{ type: "autosave", createdAt: "2026-01-01" }],
    updatedAt: "2026-01-01"
  };
  const snapshot = createProjectSnapshot(project);
  assert.equal(snapshot.title, "A Living Book");
  assert.equal(snapshot.book.chapters[0].draft, "Original text");
  assert.equal(snapshot.sourceArchive.name, "original.pdf");
  assert.equal("history" in snapshot, false);
  assert.equal("updatedAt" in snapshot, false);
});

test("snapshot size is measured as UTF-8 bytes", () => {
  assert.equal(estimateSnapshotBytes({ text: "é" }), new TextEncoder().encode('{"text":"é"}').length);
});
