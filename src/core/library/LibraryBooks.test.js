import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { StudioProjects } from "../studio/StudioProjects.js";
import { LibraryBooks } from "./LibraryBooks.js";

const storage = new Map();
globalThis.localStorage = {
  getItem(key) { return storage.has(key) ? storage.get(key) : null; },
  setItem(key, value) { storage.set(key, String(value)); },
  removeItem(key) { storage.delete(key); }
};

beforeEach(() => storage.clear());

test("a Studio book project publishes a reusable Library reading edition", () => {
  const project = StudioProjects.create({
    title: "A Living Book",
    type: "book",
    brief: "A practical guide for readers."
  });
  assert.ok(project);

  const updated = StudioProjects.update(project.id, {
    book: {
      ...project.book,
      subtitle: "A practical guide",
      author: "A Creator",
      coverDesign: { template: "botanical", palette: "ocean", alignment: "left" },
      interiorDesign: { font: "literary", width: "narrow" },
      chapters: [
        { id: "chapter-1", title: "Beginning", purpose: "Start here.", draft: "The first chapter." }
      ]
    }
  });
  assert.ok(updated);

  const result = LibraryBooks.publish(updated);
  assert.equal(result.ok, true);
  assert.equal(result.updated, false);
  assert.equal(result.book.title, "A Living Book");
  assert.equal(result.book.chapters[0].content, "The first chapter.");
  assert.deepEqual(result.book.coverDesign, { template: "botanical", palette: "ocean", alignment: "left" });
  assert.deepEqual(result.book.interiorDesign, { font: "literary", width: "narrow" });
  assert.equal(LibraryBooks.list().length, 1);
});

test("publishing again updates the existing Library edition instead of duplicating it", () => {
  const project = StudioProjects.create({ title: "Draft", type: "book", brief: "" });
  const first = StudioProjects.update(project.id, {
    book: { ...project.book, chapters: [{ id: "c1", title: "Chapter", draft: "First draft" }] }
  });
  const published = LibraryBooks.publish(first);
  const originalPublishedAt = published.book.publishedAt;

  const second = StudioProjects.update(project.id, {
    title: "Revised title",
    book: { ...first.book, chapters: [{ id: "c1", title: "Chapter", draft: "Revised draft" }] }
  });
  const updated = LibraryBooks.publish(second);

  assert.equal(updated.ok, true);
  assert.equal(updated.updated, true);
  assert.equal(updated.book.title, "Revised title");
  assert.equal(updated.book.chapters[0].content, "Revised draft");
  assert.equal(updated.book.publishedAt, originalPublishedAt);
  assert.equal(LibraryBooks.list().length, 1);
});

test("empty manuscripts are not published as reading editions", () => {
  const project = StudioProjects.create({ title: "Empty", type: "book", brief: "" });
  const result = LibraryBooks.publish(project);
  assert.deepEqual(result, { ok: false, reason: "empty-manuscript" });
});

test("HTML reading export preserves the chosen design and escapes manuscript text", async () => {
  const edition = await LibraryBooks.exportHtml({
    title: "A <Living> Book",
    subtitle: "A guide",
    author: "A Creator",
    language: "en",
    description: "A short description",
    coverDesign: { template: "celestial", palette: "midnight", alignment: "left" },
    interiorDesign: { font: "modern", width: "wide" },
    chapters: [{ title: "Opening", content: "Text with <script>alert(1)</script>" }]
  });

  assert.match(edition.filename, /a-living-book-blinkita-ebook\.html/);
  assert.match(edition.content, /cover-celestial/);
  assert.match(edition.content, /palette-midnight/);
  assert.match(edition.content, /font-modern/);
  assert.match(edition.content, /width-wide/);
  assert.match(edition.content, /Text with &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(edition.content, /<script>alert\(1\)<\/script>/);
});
