import test from "node:test";
import assert from "node:assert/strict";
import { splitPdfIntoChapters } from "./PdfBookImporter.js";

test("keeps a manuscript without clear headings in one editable chapter", () => {
  const chapters = splitPdfIntoChapters("A first paragraph with enough useful text to become the opening part of a manuscript.\n\nA second paragraph continues the original thought and gives the reader more context.");
  assert.equal(chapters.length, 1);
  assert.equal(chapters[0].title, "Imported manuscript");
  assert.match(chapters[0].draft, /second paragraph/);
});

test("recognizes explicit chapter headings and separates their content", () => {
  const text = [
    "Opening pages with an introduction that contains enough text to be preserved before the first chapter begins.",
    "CHAPTER 1",
    "The first chapter has a body of text that should remain together in the first imported section.",
    "CHAPTER 2",
    "The second chapter has its own body and should become a separate editable chapter."
  ].join("\n\n");
  const chapters = splitPdfIntoChapters(text);
  assert.equal(chapters.length, 3);
  assert.equal(chapters[1].title, "CHAPTER 1");
  assert.match(chapters[1].draft, /first chapter has a body/);
  assert.equal(chapters[2].title, "CHAPTER 2");
});

test("ignores page numbers and short uppercase fragments as chapter headings", () => {
  const chapters = splitPdfIntoChapters("INTRODUCTION\nThis is the opening text of the book and it contains enough information to be useful.\n\n12\n\nTHE\n\nThis is a continuation of the same opening chapter with more details.");
  assert.equal(chapters.length, 1);
  assert.match(chapters[0].draft, /continuation/);
});


test("preserves PDF line boundaries when text items include baseline positions", async () => {
  const { cleanPageText } = await import("./PdfBookImporter.js");
  const items = [
    { str: "A first", transform: [1, 0, 0, 1, 40, 700] },
    { str: "line", transform: [1, 0, 0, 1, 90, 700] },
    { str: "A second", transform: [1, 0, 0, 1, 40, 680] },
    { str: "line.", transform: [1, 0, 0, 1, 110, 680], hasEOL: true }
  ];
  assert.equal(cleanPageText(items), "A first line\\nA second line.");
});

test("keeps readable spacing when PDF text items have no position metadata", async () => {
  const { cleanPageText } = await import("./PdfBookImporter.js");
  assert.equal(cleanPageText([{ str: "A readable" }, { str: "sentence." }]), "A readable sentence.");
});


test("keeps extracted wrapped lines together instead of turning every line into a paragraph", () => {
  const chapters = splitPdfIntoChapters("A heading\nThe first line of a paragraph continues\non the next visual line and remains readable.\n\nA new paragraph starts here and has enough text to remain useful.");
  assert.equal(chapters.length, 1);
  assert.match(chapters[0].draft, /paragraph continues\\non the next visual line/);
  assert.doesNotMatch(chapters[0].draft, /paragraph continues\\n\\non the next/);
});
