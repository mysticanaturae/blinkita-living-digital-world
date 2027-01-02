import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./BlinkitaStudio.css";
import {
  STUDIO_CREATION_TYPES,
  STUDIO_STAGES,
  StudioProjects
} from "../../core/studio/StudioProjects";
import { LibraryBooks } from "../../core/library/LibraryBooks";
import { CreativeArchive } from "../../core/library/CreativeArchive";
import { importPdfAsChapters } from "../../core/studio/PdfBookImport";

const EMPTY_FORM = { title: "", type: "book", brief: "" };

function BookWorkspace({ project, onUpdate, onClose }) {
  const navigate = useNavigate();
  const book = project.book || { subtitle: "", author: "", language: "en", copyright: "", coverImage: null, backCoverText: "", backCoverImage: null, audience: "", promise: "", voice: "", chapters: [] };
  const bookImageSignature = [book.coverImage?.assetId, book.backCoverImage?.assetId, ...book.chapters.map(chapter => chapter.image?.assetId || "")].join("|");
  const [activeChapterId, setActiveChapterId] = useState(book.chapters[0]?.id || "");
  const [publishNotice, setPublishNotice] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [imageUrls, setImageUrls] = useState({});
  const [imageNotice, setImageNotice] = useState("");
  const [pdfImportNotice, setPdfImportNotice] = useState("");
  const [pdfImportBusy, setPdfImportBusy] = useState(false);
  const [bookAiAvailable, setBookAiAvailable] = useState(null);
  const [bookAiBusy, setBookAiBusy] = useState(false);
  const [bookAiError, setBookAiError] = useState("");
  const [bookAiDraft, setBookAiDraft] = useState(null);
  const [replaceWithAiDraft, setReplaceWithAiDraft] = useState(false);
  const [chapterAiBusy, setChapterAiBusy] = useState(false);
  const [chapterAiError, setChapterAiError] = useState("");
  const [chapterAiDraft, setChapterAiDraft] = useState(null);
  const [chapterAiTargetWords, setChapterAiTargetWords] = useState(1400);
  useEffect(() => {
    let active = true;
    fetch("/api/book-assistant", { headers: { Accept: "application/json" } })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active) setBookAiAvailable(Boolean(data?.available)); })
      .catch(() => { if (active) setBookAiAvailable(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const refs = [book.coverImage, book.backCoverImage, ...book.chapters.map(chapter => chapter.image)].filter(Boolean);
    const ids = [...new Set(refs.map(item => item.assetId).filter(Boolean))];
    const urls = {};
    Promise.all(ids.map(async id => { const record = await CreativeArchive.get(id); if (record?.blob) urls[id] = URL.createObjectURL(record.blob); }))
      .then(() => { if (active) setImageUrls(urls); else Object.values(urls).forEach(URL.revokeObjectURL); });
    return () => { active = false; Object.values(urls).forEach(URL.revokeObjectURL); };
  }, [bookImageSignature]);

  async function addBookImage(file, target, chapterId = null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setImageNotice("Please choose an image file."); return; }
    if (file.size > 20 * 1024 * 1024) { setImageNotice("Images must be 20 MB or smaller. Resize very large originals before importing."); return; }
    const result = await CreativeArchive.addFiles([file], { tags: "book artwork" });
    if (!result[0]?.ok) { setImageNotice("The image could not be saved to your Creative Archive."); return; }
    const reference = { assetId: result[0].asset.id, name: result[0].asset.name, type: result[0].asset.type };
    if (target === "chapter") updateChapter(chapterId, { image: reference });
    else updateBook({ [target]: reference });
    setImageNotice("Image added. The original is preserved in your Creative Archive.");
  }

  function removeBookImage(target, chapterId = null) {
    if (target === "chapter") updateChapter(chapterId, { image: null, imageCaption: "" });
    else updateBook({ [target]: null });
  }
  const activeChapter = book.chapters.find(chapter => chapter.id === activeChapterId) || book.chapters[0];

  function updateBook(patch) {
    const saved = onUpdate({ book: { ...book, ...patch } });
    if (saved === false) {
      setPublishNotice("Your browser could not save this change. Export a manuscript backup before continuing.");
    } else {
      setPublishNotice("");
    }
    return saved !== false;
  }

  function updateChapter(chapterId, patch) {
    return updateBook({
      chapters: book.chapters.map(chapter =>
        chapter.id === chapterId ? { ...chapter, ...patch } : chapter
      )
    });
  }

  async function prepareBookWithAI() {
    const chapters = book.chapters
      .map(chapter => ({
        id: chapter.id,
        title: String(chapter.title || "").slice(0, 240),
        purpose: String(chapter.purpose || "").slice(0, 2000),
        content: String(chapter.draft || "")
      }))
      .filter(chapter => chapter.content.trim());

    if (!chapters.length) {
      setBookAiError("Add or import your manuscript text before asking the assistant to analyse this book.");
      return;
    }

    setBookAiBusy(true);
    setBookAiError("");
    setBookAiDraft(null);
    try {
      const response = await fetch("/api/book-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "prepare",
          book: {
            title: project.title,
            subtitle: book.subtitle || "",
            author: book.author || "",
            language: book.language || "en",
            description: project.brief || "",
            chapters
          }
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The Book Assistant could not prepare this book. Please try again.");
      if (!result.draft?.profile || !result.draft?.fields) throw new Error("The assistant returned an incomplete book analysis. Nothing has been changed.");
      setBookAiDraft(result.draft);
    } catch (error) {
      setBookAiError(error.message || "The Book Assistant is temporarily unavailable.");
    } finally {
      setBookAiBusy(false);
    }
  }

  function applyBookAiDraft() {
    if (!bookAiDraft?.fields) return;
    const fields = bookAiDraft.fields;
    const choose = (current, suggested) => replaceWithAiDraft || !String(current || "").trim()
      ? String(suggested || current || "")
      : current;
    const nextPromotion = {
      ...promotion,
      hook: choose(promotion.hook, fields.hook),
      description: choose(promotion.description, fields.description),
      offer: choose(promotion.offer, fields.offer),
      callToAction: choose(promotion.callToAction, fields.callToAction),
      channels: choose(promotion.channels, fields.channels)
    };
    const chapterPurposes = new Map((bookAiDraft.chapterPurposes || []).map(item => [item.id, item.purpose]));
    const nextChapters = book.chapters.map(chapter => ({
      ...chapter,
      purpose: choose(chapter.purpose, chapterPurposes.get(chapter.id))
    }));
    const updated = onUpdate({
      brief: choose(project.brief, fields.description),
      book: {
        ...book,
        subtitle: choose(book.subtitle, fields.subtitle),
        audience: choose(book.audience, fields.audience),
        promise: choose(book.promise, fields.promise),
        voice: choose(book.voice, fields.voice),
        promotion: nextPromotion,
        chapters: nextChapters,
        intelligenceProfile: bookAiDraft.profile,
        intelligenceEvidence: bookAiDraft.evidence || {},
        intelligenceNeedsAuthorInput: bookAiDraft.needsAuthorInput || [],
        intelligencePreparedAt: new Date().toISOString()
      }
    });
    if (updated === false) {
      setBookAiError("Your browser could not save the AI suggestions. Export a manuscript backup and check available storage.");
      return;
    }
    setBookAiDraft(null);
    setBookAiError("");
    setReplaceWithAiDraft(false);
    setPublishNotice("AI suggestions have been added to your book. Review and edit every field before publishing.");
  }

  async function generateActiveChapterWithAI() {
    if (!activeChapter) return;
    setChapterAiBusy(true);
    setChapterAiError("");
    setChapterAiDraft(null);
    const chapterIndex = book.chapters.findIndex(chapter => chapter.id === activeChapter.id);
    const previousChapters = book.chapters.slice(Math.max(0, chapterIndex - 3), chapterIndex);
    const summaries = new Map((book.intelligenceProfile?.chapterSummaries || []).map(item => [item.id, item.summary]));
    const context = previousChapters.map(chapter => ({
      title: chapter.title || "Untitled chapter",
      summary: summaries.get(chapter.id) || chapter.aiDraftSummary || "",
      content: String(chapter.draft || "").slice(-12000)
    }));
    try {
      const response = await fetch("/api/book-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "generate-chapter",
          targetWords: chapterAiTargetWords,
          book: {
            title: project.title,
            subtitle: book.subtitle || "",
            author: book.author || "",
            language: book.language || "en",
            description: project.brief || "",
            audience: book.audience || "",
            promise: book.promise || "",
            voice: book.voice || "",
            chapters: book.chapters.map(chapter => ({
              id: chapter.id,
              title: chapter.title || "",
              purpose: chapter.purpose || "",
              status: chapter.draft?.trim() ? "draft-started" : "not-started"
            }))
          },
          chapter: {
            id: activeChapter.id,
            title: activeChapter.title || "",
            purpose: activeChapter.purpose || "",
            notes: activeChapter.authorNotes || "",
            existingDraft: activeChapter.draft || ""
          },
          context
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The AI Book Creator could not generate this chapter. Please try again.");
      if (!result.draft?.id || !result.draft?.content?.trim()) {
        throw new Error("The assistant returned an incomplete chapter. Your existing manuscript has not been changed.");
      }
      setChapterAiDraft(result.draft);
    } catch (error) {
      setChapterAiError(error.message || "The AI Book Creator is temporarily unavailable.");
    } finally {
      setChapterAiBusy(false);
    }
  }

  function applyChapterAiDraft() {
    if (!chapterAiDraft?.id || !chapterAiDraft.content?.trim()) return;
    const saved = updateChapter(chapterAiDraft.id, {
      draft: chapterAiDraft.content,
      aiDraftSummary: chapterAiDraft.summary || "",
      aiContinuityNotes: chapterAiDraft.continuityNotes || [],
      aiAuthorReview: chapterAiDraft.authorReview || [],
      aiDraftGeneratedAt: new Date().toISOString()
    });
    if (!saved) {
      setChapterAiError("The generated chapter could not be saved. Your previous chapter text remains in place. Export a manuscript backup and check available browser storage.");
      return;
    }
    setChapterAiDraft(null);
    setChapterAiError("");
    setPublishNotice("The AI chapter draft has been saved. Review it carefully and make it your own before moving on.");
  }

  async function importPdf(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (book.chapters.some(chapter => chapter.draft?.trim()) && !window.confirm("Importing this PDF will replace the current chapter drafts in this book. Continue?")) {
      event.target.value = "";
      return;
    }
    setPdfImportBusy(true);
    setPdfImportNotice("Reading the PDF and preparing editable chapters...");
    try {
      const parsed = await importPdfAsChapters(file);
      let sourceArchive = project.sourceArchive;
      if (!sourceArchive || sourceArchive.name !== file.name || !sourceArchive.assetId) {
        const saved = await CreativeArchive.addFiles([file], {
          tags: "book source PDF",
          description: "Original PDF preserved as the source for this Book Creator project."
        });
        if (!saved[0]?.ok) throw new Error("The PDF text was extracted, but the original could not be preserved in your Creative Archive. Check available browser storage and try again.");
        const asset = saved[0].asset;
        sourceArchive = {
          assetId: asset.id,
          name: asset.name,
          category: asset.category,
          mimeType: asset.type,
          importedAt: asset.createdAt
        };
      }
      const nextBook = {
        ...book,
        chapters: parsed.chapters,
        sourceImport: {
          type: "pdf",
          name: file.name,
          pageCount: parsed.pageCount,
          extractedCharacters: parsed.extractedCharacters,
          importedAt: new Date().toISOString()
        }
      };
      const updated = onUpdate({
        title: project.title.startsWith("Develop: ") ? parsed.title : project.title,
        sourceArchive,
        book: nextBook
      });
      if (updated === false) throw new Error("The manuscript could not be saved in this browser. Export a backup and check available storage.");
      setActiveChapterId(parsed.chapters[0]?.id || "");
      setPdfImportNotice(`Imported ${parsed.pageCount} PDF page(s) into ${parsed.chapters.length} editable chapter(s). The original PDF is preserved in My Creative Archive.`);
    } catch (error) {
      setPdfImportNotice(error.message || "The PDF could not be imported. Please try another file.");
    } finally {
      setPdfImportBusy(false);
      event.target.value = "";
    }
  }


  function addChapter() {
    const chapter = {
      id: `chapter-${Date.now()}`,
      title: `Chapter ${book.chapters.length + 1}`,
      purpose: "",
      draft: ""
    };
    updateBook({ chapters: [...book.chapters, chapter] });
    setActiveChapterId(chapter.id);
  }

  function removeChapter(chapterId) {
    if (book.chapters.length <= 1) return;
    const remaining = book.chapters.filter(chapter => chapter.id !== chapterId);
    updateBook({ chapters: remaining });
    if (activeChapterId === chapterId) setActiveChapterId(remaining[0].id);
  }

  async function importArchivedPdf() {
    if (!project.sourceArchive?.assetId) return;
    try {
      const record = await CreativeArchive.get(project.sourceArchive.assetId);
      if (!record?.blob) {
        setPdfImportNotice("The archived PDF could not be found in this browser. Re-import the original PDF from your computer.");
        return;
      }
      const file = new File([record.blob], record.name, { type: record.type || "application/pdf" });
      await importPdf({ target: { files: [file], value: "" } });
    } catch (error) {
      setPdfImportNotice(error.message || "The archived PDF could not be opened.");
    }
  }

  function publishBook() {
    setIsPublished(false);
    const result = LibraryBooks.publish(project);
    if (!result.ok) {
      const messages = {
        "not-a-book": "This workspace is not a book project.",
        "empty-manuscript": "Add some chapter text before publishing a reading edition.",
        "storage-unavailable": "The browser could not save this edition. Export a backup and try again."
      };
      setPublishNotice(messages[result.reason] || "The book could not be added to your Library.");
      return;
    }
    onUpdate({ stage: "publish" });
    setIsPublished(true);
    setPublishNotice(result.updated
      ? "Your Library edition has been updated. Open Library to read or export it."
      : "Your digital reading edition is now saved in your Library on this device.");
  }

  const promotion = book.promotion || { hook: "", description: "", offer: "", callToAction: "", channels: "" };

  function updatePromotion(field, value) {
    updateBook({ promotion: { ...promotion, [field]: value } });
  }

  function exportPromotionKit() {
    const lines = [
      `${project.title} · BLINKITA BOOK PROMOTION KIT`,
      book.subtitle || "",
      book.author ? `By ${book.author}` : "",
      "",
      "THE OPENING HOOK",
      promotion.hook || "[Write one sentence that makes the right reader curious.]",
      "",
      "BOOK DESCRIPTION",
      promotion.description || project.brief || "[Describe the book and the value it offers.]",
      "",
      "THE READER OFFER",
      promotion.offer || book.promise || "[What will the reader gain or experience?]",
      "",
      "CALL TO ACTION",
      promotion.callToAction || "[Tell the reader what to do next.]",
      "",
      "PROMOTION CHANNELS",
      promotion.channels || "[Website, email, social media, partners, events...]",
      "",
      "AUTHOR / RIGHTS",
      book.author || "",
      book.copyright || ""
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-book"}-promotion-kit.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function exportDigitalEdition() {
    const exportBook = { ...book, title: project.title, description: project.brief, chapters: book.chapters.map(chapter => ({ ...chapter, content: chapter.draft || "" })) };
    const edition = await LibraryBooks.exportHtml(exportBook);
    if (!edition) return;
    const blob = new Blob([edition.content], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = edition.filename; link.click();
    URL.revokeObjectURL(url);
  }

  function exportManuscript() {
    const lines = [
      project.title,
      book.subtitle,
      book.author ? `By: ${book.author}` : "",
      book.copyright || "",
      "",
      `ABOUT THIS BOOK`,
      project.brief,
      `For: ${book.audience || "Not specified"}`,
      `Reader promise: ${book.promise || "Not specified"}`,
      `Writing voice: ${book.voice || "Not specified"}`,
      "",
      ...book.chapters.flatMap((chapter, index) => [
        `${index + 1}. ${chapter.title}`,
        chapter.purpose,
        "",
        chapter.draft,
        "",
        ""
      ])
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-book"}-manuscript.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="studio-book-workspace" aria-labelledby="studio-book-title">
      <div className="studio-book-topbar">
        <div>
          <span className="studio-section-eyebrow">BOOK CREATOR™ · YOUR MANUSCRIPT</span>
          <h2 id="studio-book-title">{project.title}</h2>
          <p>Your book takes shape one clear decision and one chapter at a time. Your changes save automatically in this browser.</p>
        </div>
        <button type="button" className="studio-secondary-button" onClick={onClose}>← BACK TO MY CREATIONS</button>
      </div>

      {project.sourceArchive && (
        <div className="studio-source-origin" role="note">
          <span className="studio-section-eyebrow">SOURCE FILE · ORIGINAL PRESERVED</span>
          <strong>{project.sourceArchive.name}</strong>
          <p>This project is a new working space linked to your archived original. Editing this project does not overwrite the source file.</p>
          {project.sourceArchive.category === "document" && (project.sourceArchive.mimeType === "application/pdf" || project.sourceArchive.name?.toLowerCase().endsWith(".pdf")) && (
            <button type="button" className="studio-primary-button" onClick={importArchivedPdf} disabled={pdfImportBusy}>
              {pdfImportBusy ? "READING ARCHIVED PDF..." : "CONVERT THIS ARCHIVED PDF INTO MY MANUSCRIPT →"}
            </button>
          )}
          <button type="button" className="studio-secondary-button" onClick={() => navigate("/world/library")}>RETURN TO MY CREATIVE ARCHIVE →</button>
        </div>
      )}

      <section className="studio-pdf-import" aria-labelledby="studio-pdf-import-title">
        <div>
          <span className="studio-section-eyebrow">START WITH WORK YOU ALREADY HAVE</span>
          <h3 id="studio-pdf-import-title">Turn an existing PDF into an editable book.</h3>
          <p>Import a text-based PDF and BLINKITA Studio will extract its selectable text into editable manuscript chapters. Text is processed in your browser; the PDF itself is not uploaded to BLINKITA servers. The first import loads the PDF reading engine from cdnjs. Your original stays safely preserved in My Creative Archive.</p>
          <label className={`studio-pdf-import-button ${pdfImportBusy ? "is-busy" : ""}`}>
            {pdfImportBusy ? "READING YOUR PDF..." : "↑ IMPORT PDF MANUSCRIPT"}
            <input type="file" accept=".pdf,application/pdf" disabled={pdfImportBusy} onChange={importPdf} />
          </label>
          {pdfImportNotice && <p className="studio-pdf-import-status" role="status">{pdfImportNotice}</p>}
          <small>Scanned PDFs that contain only page images need OCR before their text can be edited. OCR and complex original page-layout reconstruction are planned as a separate enhancement.</small>
        </div>
        <div className="studio-pdf-import-mark" aria-hidden="true"><span>PDF</span><strong>→</strong><span>BOOK</span></div>
      </section>
      <div className="studio-book-layout">
        <aside className="studio-book-sidebar">
          <span className="studio-section-eyebrow">YOUR BOOK STRUCTURE</span>
          <div className="studio-chapter-list">
            {book.chapters.map((chapter, index) => (
              <button
                type="button"
                key={chapter.id}
                className={`studio-chapter-nav ${activeChapter?.id === chapter.id ? "is-active" : ""}`}
                onClick={() => setActiveChapterId(chapter.id)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{chapter.title || "Untitled chapter"}</strong>
                <small>{chapter.draft?.trim() ? "DRAFT STARTED" : "NOT STARTED"}</small>
              </button>
            ))}
          </div>
          <button type="button" className="studio-add-chapter" onClick={addChapter}>＋ ADD A CHAPTER</button>
          <button type="button" className="studio-export-button" onClick={exportManuscript}>↓ EXPORT MANUSCRIPT (.TXT)</button>
          <button type="button" className="studio-export-button" onClick={exportDigitalEdition}>↓ EXPORT DESIGNED EBOOK (.HTML)</button>
          <button type="button" className="studio-publish-button" onClick={publishBook}>PUBLISH READING EDITION →</button>
          {publishNotice && <p className="studio-publish-notice" role="status">{publishNotice}</p>}
          {isPublished && <button type="button" className="studio-secondary-button studio-open-library-button" onClick={() => navigate("/world/library")}>OPEN MY LIBRARY ↗</button>}
        </aside>

        <div className="studio-book-main">
          <section className="studio-book-ai" aria-labelledby="studio-book-ai-title">
            <div className="studio-book-ai-heading">
              <div>
                <span className="studio-section-eyebrow">BLINKITA AI BOOK ASSISTANT</span>
                <h3 id="studio-book-ai-title">Let your book explain itself.</h3>
                <p>The assistant reads your editable manuscript and prepares a first draft for the book foundation, reader profile, chapter purposes and promotion kit. You stay in control of every field.</p>
              </div>
              <button type="button" className="studio-primary-button" onClick={prepareBookWithAI} disabled={bookAiBusy || !bookAiAvailable}>
                {bookAiBusy ? "ANALYSING YOUR BOOK..." : "✧ PREPARE EVERYTHING WITH AI"}
              </button>
            </div>
            <p className="studio-book-ai-privacy">Your manuscript text is sent securely to the configured AI provider for this analysis. Your original PDF remains in your Creative Archive and is not changed. The AI profile and accepted suggestions are saved with this Studio project in this browser.</p>
            {bookAiAvailable === false && <p className="studio-book-ai-status" role="status">AI Book Assistant is not connected yet. Add an AI Gateway credential to the project environment to activate it. Your book and manual editing tools remain available.</p>}
            {bookAiBusy && <p className="studio-book-ai-status" role="status">Reading {book.chapters.filter(chapter => chapter.draft?.trim()).length} manuscript section(s), identifying the book’s central ideas and preparing grounded suggestions…</p>}
            {bookAiError && <p className="studio-book-ai-error" role="alert">{bookAiError}</p>}
            {bookAiDraft && (
              <div className="studio-book-ai-review">
                <div className="studio-book-ai-profile">
                  <span className="studio-section-eyebrow">BOOK INTELLIGENCE PROFILE · PREVIEW</span>
                  <h4>{bookAiDraft.profile.title || project.title}</h4>
                  <p>{bookAiDraft.profile.summary}</p>
                  {bookAiDraft.profile.themes?.length > 0 && <p><strong>Core themes:</strong> {bookAiDraft.profile.themes.join(" · ")}</p>}
                  {bookAiDraft.profile.readerProblems?.length > 0 && <p><strong>Reader questions:</strong> {bookAiDraft.profile.readerProblems.join(" · ")}</p>}
                  {bookAiDraft.profile.readerOutcomes?.length > 0 && <p><strong>Reader outcomes:</strong> {bookAiDraft.profile.readerOutcomes.join(" · ")}</p>}
                </div>
                <div className="studio-book-ai-evidence">
                  <span className="studio-section-eyebrow">WHY THE ASSISTANT SUGGESTS THIS</span>
                  <p>Each evidence note points to a chapter and a short passage from your manuscript. Use these references to check whether the suggestions genuinely reflect your book.</p>
                  {Object.entries(bookAiDraft.evidence || {}).slice(0, 6).map(([field, evidence]) => (
                    <div className="studio-book-ai-evidence-item" key={field}>
                      <strong>{field.replace(/[A-Z]/g, letter => " " + letter).replace(/^./, letter => letter.toUpperCase())}</strong>
                      <span>{evidence.chapter || "Manuscript"}{evidence.quote ? " · “" + evidence.quote + "”" : ""}</span>
                    </div>
                  ))}
                </div>
                {bookAiDraft.needsAuthorInput?.length > 0 && (
                  <div className="studio-book-ai-missing">
                    <strong>Still needs your confirmation</strong>
                    <ul>{bookAiDraft.needsAuthorInput.map(item => <li key={item}>{item}</li>)}</ul>
                  </div>
                )}
                <label className="studio-book-ai-replace">
                  <input type="checkbox" checked={replaceWithAiDraft} onChange={event => setReplaceWithAiDraft(event.target.checked)} />
                  Replace existing text in the fields below with the AI draft. Leave this unchecked to fill empty fields only.
                </label>
                <div className="studio-book-ai-actions">
                  <button type="button" className="studio-primary-button" onClick={applyBookAiDraft}>USE THESE SUGGESTIONS</button>
                  <button type="button" className="studio-secondary-button" onClick={() => setBookAiDraft(null)}>DISCARD DRAFT</button>
                  <button type="button" className="studio-secondary-button" onClick={prepareBookWithAI} disabled={bookAiBusy}>GENERATE AGAIN</button>
                </div>
              </div>
            )}
          </section>
          <details className="studio-book-planning" open>
            <summary>BOOK FOUNDATION <span>Define the heart of your book</span></summary>
            <div className="studio-book-foundation-grid">
              <label className="studio-field">
                <span>SUBTITLE</span>
                <input value={book.subtitle} onChange={event => updateBook({ subtitle: event.target.value })} placeholder="A subtitle, if you have one" />
              </label>
              <label className="studio-field">
                <span>AUTHOR / CREATOR</span>
                <input value={book.author || ""} onChange={event => updateBook({ author: event.target.value })} placeholder="Name shown on the reading edition" />
              </label>
              <label className="studio-field">
                <span>EDITION LANGUAGE</span>
                <select value={book.language || "en"} onChange={event => updateBook({ language: event.target.value })}>
                  <option value="en">English</option>
                  <option value="sl">Slovenščina</option>
                  <option value="es">Español</option>
                  <option value="de">Deutsch</option>
                  <option value="fr">Français</option>
                  <option value="other">Other / multilingual</option>
                </select>
              </label>
              <label className="studio-field">
                <span>WHO IS THIS BOOK FOR?</span>
                <input value={book.audience} onChange={event => updateBook({ audience: event.target.value })} placeholder="Describe your intended reader" />
              </label>
              <label className="studio-field">
                <span>COPYRIGHT / RIGHTS NOTE</span>
                <textarea rows={2} value={book.copyright || ""} onChange={event => updateBook({ copyright: event.target.value })} placeholder="For example: © 2027 Author name. All rights reserved." />
              </label>
              <label className="studio-field">
                <span>WHAT WILL THE READER TAKE AWAY?</span>
                <textarea rows={2} value={book.promise} onChange={event => updateBook({ promise: event.target.value })} placeholder="What understanding, experience or change does this book offer?" />
              </label>
              <label className="studio-field">
                <span>HOW SHOULD THE BOOK SOUND?</span>
                <textarea rows={2} value={book.voice} onChange={event => updateBook({ voice: event.target.value })} placeholder="For example: warm, practical, thoughtful, playful..." />
              </label>
            </div>
          </details>

          <details className="studio-book-planning" open>
            <summary>COVER DESIGNER <span>Choose a visual direction and see your cover take shape</span></summary>
            <div className="studio-cover-designer">
              <div className="studio-cover-controls">
                <label className="studio-field"><span>COVER STYLE</span>
                  <select value={book.coverDesign?.template || "editorial"} onChange={event => updateBook({ coverDesign: { ...(book.coverDesign || {}), template: event.target.value } })}>
                    <option value="editorial">Editorial · timeless</option>
                    <option value="minimal">Minimal · modern</option>
                    <option value="botanical">Botanical · organic</option>
                    <option value="celestial">Celestial · atmospheric</option>
                  </select>
                </label>
                <label className="studio-field"><span>COLOUR PALETTE</span>
                  <select value={book.coverDesign?.palette || "emerald"} onChange={event => updateBook({ coverDesign: { ...(book.coverDesign || {}), palette: event.target.value } })}>
                    <option value="emerald">Emerald & champagne</option>
                    <option value="ocean">Ocean & ivory</option>
                    <option value="earth">Earth & terracotta</option>
                    <option value="midnight">Midnight & gold</option>
                    <option value="rose">Rose & plum</option>
                  </select>
                </label>
                <label className="studio-field"><span>TITLE ALIGNMENT</span>
                  <select value={book.coverDesign?.alignment || "center"} onChange={event => updateBook({ coverDesign: { ...(book.coverDesign || {}), alignment: event.target.value } })}>
                    <option value="center">Centered</option>
                    <option value="left">Left aligned</option>
                  </select>
                </label>
              </div>
              <div className={"studio-cover-live studio-cover-" + (book.coverDesign?.template || "editorial") + " studio-palette-" + (book.coverDesign?.palette || "emerald") + " studio-align-" + (book.coverDesign?.alignment || "center")}>
                {book.coverImage?.assetId && imageUrls[book.coverImage.assetId] && <img className="studio-cover-live-image" src={imageUrls[book.coverImage.assetId]} alt="" />}
                <div className="studio-cover-live-overlay">
                  <span>BLINKITA · LIVING KNOWLEDGE</span>
                  <h3>{project.title || "Your book title"}</h3>
                  {book.subtitle && <p>{book.subtitle}</p>}
                  {book.author && <small>{book.author}</small>}
                </div>
              </div>
              <p className="studio-cover-help">This is a live design preview. Your selected style, palette and alignment are saved with the book and used in the exported digital edition.</p>
            </div>
            <div className="studio-book-foundation-grid">
              <div className="studio-book-art-field">
                <span className="studio-section-eyebrow">FRONT COVER ARTWORK</span>
                {book.coverImage?.assetId && imageUrls[book.coverImage.assetId] ? <img className="studio-book-art-preview" src={imageUrls[book.coverImage.assetId]} alt="Front cover artwork preview" /> : <div className="studio-book-art-placeholder">Your cover image will appear here</div>}
                <label className="studio-import-art-button">＋ ADD COVER IMAGE<input type="file" accept="image/*" onChange={event => { addBookImage(event.target.files?.[0], "coverImage"); event.target.value = ""; }} /></label>
                {book.coverImage && <button type="button" className="studio-delete-button" onClick={() => removeBookImage("coverImage")}>REMOVE COVER IMAGE</button>}
              </div>
              <div className="studio-book-art-field">
                <span className="studio-section-eyebrow">BACK COVER ARTWORK</span>
                {book.backCoverImage?.assetId && imageUrls[book.backCoverImage.assetId] ? <img className="studio-book-art-preview" src={imageUrls[book.backCoverImage.assetId]} alt="Back cover artwork preview" /> : <div className="studio-book-art-placeholder">Optional back cover image</div>}
                <label className="studio-import-art-button">＋ ADD BACK COVER IMAGE<input type="file" accept="image/*" onChange={event => { addBookImage(event.target.files?.[0], "backCoverImage"); event.target.value = ""; }} /></label>
                {book.backCoverImage && <button type="button" className="studio-delete-button" onClick={() => removeBookImage("backCoverImage")}>REMOVE BACK COVER IMAGE</button>}
              </div>
              <label className="studio-field studio-book-backcopy"><span>BACK COVER TEXT / BOOK DESCRIPTION</span><textarea rows={5} value={book.backCoverText || ""} onChange={event => updateBook({ backCoverText: event.target.value })} placeholder="Write the description readers will find on the back cover..." /></label>
            </div>
            <div className="studio-book-mockup-preview">
              <span className="studio-section-eyebrow">LIVE COVER MOCKUP</span>
              <div className="studio-book-mockup-row">
                <div className="studio-book-mockup">
                  {book.coverImage?.assetId && imageUrls[book.coverImage.assetId] && <img src={imageUrls[book.coverImage.assetId]} alt="" />}
                  <strong>{project.title}</strong>{book.subtitle && <span>{book.subtitle}</span>}{book.author && <small>{book.author}</small>}
                  <em>PRINT BOOK</em>
                </div>
                <div className="studio-device-mockup studio-tablet-mockup">
                  <div className="studio-device-screen">{book.coverImage?.assetId && imageUrls[book.coverImage.assetId] && <img src={imageUrls[book.coverImage.assetId]} alt="" />}<strong>{project.title}</strong></div>
                  <small>TABLET EDITION</small>
                </div>
                <div className="studio-device-mockup studio-phone-mockup">
                  <div className="studio-device-screen">{book.coverImage?.assetId && imageUrls[book.coverImage.assetId] && <img src={imageUrls[book.coverImage.assetId]} alt="" />}<strong>{project.title}</strong></div>
                  <small>MOBILE EDITION</small>
                </div>
              </div>
              <p>Preview of the cover composition. A full drag-and-drop layout editor and downloadable 3D mockup templates are planned for a later design-tool layer.</p>
            </div>
          </details>
          <details className="studio-book-planning">
            <summary>INTERIOR PAGE DESIGN <span>Choose the reading atmosphere of your ebook</span></summary>
            <div className="studio-book-foundation-grid">
              <label className="studio-field"><span>READING TYPEFACE</span>
                <select value={book.interiorDesign?.font || "classic"} onChange={event => updateBook({ interiorDesign: { ...(book.interiorDesign || {}), font: event.target.value } })}>
                  <option value="classic">Classic serif</option>
                  <option value="modern">Modern sans serif</option>
                  <option value="literary">Literary serif</option>
                </select>
              </label>
              <label className="studio-field"><span>READING WIDTH</span>
                <select value={book.interiorDesign?.width || "comfortable"} onChange={event => updateBook({ interiorDesign: { ...(book.interiorDesign || {}), width: event.target.value } })}>
                  <option value="comfortable">Comfortable · 820 px</option>
                  <option value="narrow">Focused · 680 px</option>
                  <option value="wide">Wide · 960 px</option>
                </select>
              </label>
            </div>
            <p className="studio-cover-help">These settings affect the exported HTML reading edition. You can change them at any time without changing your manuscript.</p>
          </details>
          {imageNotice && <p className="studio-publish-notice" role="status">{imageNotice}</p>}
          {activeChapter ? (
            <div className="studio-chapter-editor">
              <div className="studio-chapter-editor-heading">
                <div>
                  <span className="studio-section-eyebrow">CHAPTER {book.chapters.findIndex(chapter => chapter.id === activeChapter.id) + 1}</span>
                  <h3>Shape this chapter.</h3>
                </div>
                {book.chapters.length > 1 && (
                  <button type="button" className="studio-delete-button" onClick={() => removeChapter(activeChapter.id)}>REMOVE CHAPTER</button>
                )}
              </div>
              <label className="studio-field">
                <span>CHAPTER TITLE</span>
                <input value={activeChapter.title} onChange={event => updateChapter(activeChapter.id, { title: event.target.value })} placeholder="Name this chapter" />
              </label>
              <label className="studio-field">
                <span>WHAT SHOULD THIS CHAPTER DO?</span>
                <textarea rows={3} value={activeChapter.purpose} onChange={event => updateChapter(activeChapter.id, { purpose: event.target.value })} placeholder="The key idea, story or question this chapter will explore..." />
              </label>
              <section className="studio-chapter-ai" aria-label="AI chapter writing assistant">
                <div className="studio-chapter-ai-heading">
                  <div>
                    <span className="studio-section-eyebrow">BLINKITA AI BOOK CREATOR</span>
                    <h4>Develop this chapter with AI.</h4>
                    <p>Generate one chapter at a time. The assistant uses your book foundation, chapter purpose and previous chapters to maintain continuity. Your existing text stays untouched until you choose to replace it.</p>
                  </div>
                  <div className="studio-chapter-ai-controls">
                    <label>
                      <span>APPROX. WORD COUNT</span>
                      <select value={chapterAiTargetWords} onChange={event => setChapterAiTargetWords(Number(event.target.value))} disabled={chapterAiBusy}>
                        <option value={800}>800 words</option>
                        <option value={1200}>1,200 words</option>
                        <option value={1400}>1,400 words</option>
                        <option value={1800}>1,800 words</option>
                        <option value={2200}>2,200 words</option>
                        <option value={2800}>2,800 words</option>
                      </select>
                    </label>
                    <button type="button" className="studio-primary-button" onClick={generateActiveChapterWithAI} disabled={chapterAiBusy || !bookAiAvailable}>
                      {chapterAiBusy ? "WRITING THIS CHAPTER..." : "✧ GENERATE CHAPTER"}
                    </button>
                  </div>
                </div>
                {chapterAiBusy && <p className="studio-book-ai-status" role="status">Developing “{activeChapter.title}” and checking its connection to the surrounding book. Your current manuscript remains unchanged.</p>}
                {chapterAiError && <p className="studio-book-ai-error" role="alert">{chapterAiError}</p>}
                {chapterAiDraft?.id === activeChapter.id && (
                  <div className="studio-chapter-ai-preview">
                    <div className="studio-chapter-ai-preview-header">
                      <div>
                        <span className="studio-section-eyebrow">AI DRAFT · REVIEW BEFORE APPLYING</span>
                        <h5>{chapterAiDraft.title || activeChapter.title}</h5>
                        {chapterAiDraft.summary && <p>{chapterAiDraft.summary}</p>}
                      </div>
                      <span>{chapterAiDraft.content.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words</span>
                    </div>
                    <pre>{chapterAiDraft.content}</pre>
                    {chapterAiDraft.continuityNotes?.length > 0 && (
                      <div className="studio-chapter-ai-notes">
                        <strong>Continuity notes for later chapters</strong>
                        <ul>{chapterAiDraft.continuityNotes.map((item, index) => <li key={index}>{item}</li>)}</ul>
                      </div>
                    )}
                    {chapterAiDraft.authorReview?.length > 0 && (
                      <div className="studio-chapter-ai-notes">
                        <strong>Points for your review</strong>
                        <ul>{chapterAiDraft.authorReview.map((item, index) => <li key={index}>{item}</li>)}</ul>
                      </div>
                    )}
                    <div className="studio-book-ai-actions">
                      <button type="button" className="studio-primary-button" onClick={applyChapterAiDraft}>REPLACE CHAPTER TEXT WITH THIS DRAFT</button>
                      <button type="button" className="studio-secondary-button" onClick={() => setChapterAiDraft(null)}>DISCARD DRAFT</button>
                      <button type="button" className="studio-secondary-button" onClick={generateActiveChapterWithAI} disabled={chapterAiBusy}>GENERATE ANOTHER VERSION</button>
                    </div>
                  </div>
                )}
                {bookAiAvailable === false && <p className="studio-book-ai-status" role="status">Connect the server-side AI Gateway to activate chapter generation. You can continue writing and editing manually.</p>}
              </section>
              <div className="studio-chapter-image-field">
                <span className="studio-section-eyebrow">CHAPTER IMAGE</span>
                {activeChapter.image?.assetId && imageUrls[activeChapter.image.assetId] ? <img className="studio-chapter-image-preview" src={imageUrls[activeChapter.image.assetId]} alt={activeChapter.imageCaption || activeChapter.title} /> : <p>Add a photograph, illustration, diagram or other visual for this chapter.</p>}
                <label className="studio-import-art-button">＋ ADD / REPLACE CHAPTER IMAGE<input type="file" accept="image/*" onChange={event => { addBookImage(event.target.files?.[0], "chapter", activeChapter.id); event.target.value = ""; }} /></label>
                {activeChapter.image && <button type="button" className="studio-delete-button" onClick={() => removeBookImage("chapter", activeChapter.id)}>REMOVE IMAGE</button>}
                {activeChapter.image && <label className="studio-field"><span>IMAGE CAPTION / CREDIT</span><input value={activeChapter.imageCaption || ""} onChange={event => updateChapter(activeChapter.id, { imageCaption: event.target.value })} placeholder="Caption, source or photographer credit" /></label>}
              </div>
              <label className="studio-field studio-manuscript-field">
                <span>YOUR MANUSCRIPT</span>
                <textarea
                  rows={16}
                  value={activeChapter.draft}
                  onChange={event => updateChapter(activeChapter.id, { draft: event.target.value })}
                  placeholder="Begin writing here. You can write freely, develop an outline or paste a draft you already have..."
                />
              </label>
              <div className="studio-editor-save-state"><span className="studio-save-dot" /> SAVED AUTOMATICALLY IN THIS BROWSER</div>
            </div>
          ) : (
            <div className="studio-empty-state"><h3>Your book structure is ready.</h3><button type="button" className="studio-primary-button" onClick={addChapter}>ADD YOUR FIRST CHAPTER</button></div>
          )}
        </div>
      </div>

      <details className="studio-book-planning studio-book-promotion">
        <summary>BOOK PROMOTION KIT <span>Prepare the message that introduces your book</span></summary>
        <div className="studio-book-foundation-grid">
          <label className="studio-field">
            <span>THE OPENING HOOK</span>
            <textarea rows={2} value={promotion.hook} onChange={event => updatePromotion("hook", event.target.value)} placeholder="One clear sentence that makes the right reader want to know more..." />
          </label>
          <label className="studio-field">
            <span>BOOK DESCRIPTION</span>
            <textarea rows={4} value={promotion.description} onChange={event => updatePromotion("description", event.target.value)} placeholder="Describe what the book explores, who it serves and why it matters..." />
          </label>
          <label className="studio-field">
            <span>WHAT DOES THE READER RECEIVE?</span>
            <textarea rows={3} value={promotion.offer} onChange={event => updatePromotion("offer", event.target.value)} placeholder="The knowledge, experience, practical value or transformation the book offers..." />
          </label>
          <label className="studio-field">
            <span>CALL TO ACTION</span>
            <input value={promotion.callToAction} onChange={event => updatePromotion("callToAction", event.target.value)} placeholder="For example: Discover the book / Get your copy" />
          </label>
          <label className="studio-field">
            <span>WHERE WILL YOU PROMOTE IT?</span>
            <textarea rows={2} value={promotion.channels} onChange={event => updatePromotion("channels", event.target.value)} placeholder="Website, newsletter, Facebook, Instagram, partners, events..." />
          </label>
        </div>
        <div className="studio-form-actions">
          <p className="studio-editor-save-state"><span className="studio-save-dot" /> PROMOTION NOTES SAVE WITH YOUR STUDIO PROJECT</p>
          <button type="button" className="studio-export-button" onClick={exportPromotionKit}>↓ DOWNLOAD PROMOTION KIT (.TXT)</button>
        </div>
      </details>
    </section>
  );
}


const CREATOR_WORKSPACE_CONFIG = {
  app: {
    eyebrow: "APP CREATOR™",
    intro: "Turn your idea into a clear digital product plan. Shape the experience first; the technical build can follow when the connections are ready.",
    sections: [
      { id: "vision", label: "PRODUCT VISION", title: "Begin with the purpose.", description: "Define the problem, the people and the change your app should create.", fields: [
        ["problem", "WHAT SHOULD YOUR APP SOLVE?", "Describe the need, challenge or opportunity. What is missing today?"],
        ["audience", "WHO IS IT FOR?", "Describe the people who will use this app and what matters to them."],
        ["promise", "WHAT WILL PEOPLE BE ABLE TO DO?", "Describe the main outcome or experience your app should make possible."]
      ]},
      { id: "experience", label: "USER EXPERIENCE", title: "Map the experience.", description: "Imagine how someone enters, moves through and benefits from your app.", fields: [
        ["features", "KEY FEATURES", "List the essential things people should be able to do. Start with the most important."],
        ["pages", "PAGES & SCREENS", "What pages, dashboards or spaces might the app need?"],
        ["journey", "A TYPICAL USER JOURNEY", "Describe a simple journey from opening the app to achieving something meaningful."],
        ["accounts", "ACCOUNTS, PROFILES & DATA", "What information should be saved? Do people need profiles, private spaces or shared access?"]
      ]},
      { id: "build", label: "BUILD PLAN", title: "Prepare the build.", description: "Capture the practical requirements without needing to know the technology yet.", fields: [
        ["integrations", "TOOLS & CONNECTIONS", "Does the app need payments, email, calendars, maps, AI or other services?"],
        ["design", "DESIGN DIRECTION", "Describe the atmosphere, colours, visual references and accessibility needs."],
        ["launch", "WHAT DOES READY MEAN?", "What must work before the first version can be shared?"]
      ]},
      { id: "notes", label: "PROJECT NOTES", title: "Keep every useful thought.", description: "Questions, decisions, future ideas and things to remember.", fields: [
        ["notes", "IDEAS, DECISIONS & NEXT STEPS", "Add anything you want to keep with this project."]
      ]}
    ]
  },
  brand: {
    eyebrow: "BRAND CREATOR™",
    intro: "Build a brand with a clear heart, a recognisable identity and an offer people can understand.",
    sections: [
      { id: "essence", label: "BRAND ESSENCE", title: "Find the heart of the brand.", description: "Start with the reason this brand needs to exist.", fields: [
        ["purpose", "WHY DOES THIS BRAND EXIST?", "What do you want to change, contribute or make possible?"],
        ["audience", "WHO SHOULD IT REACH?", "Describe the people you want to serve. What do they need and value?"],
        ["difference", "WHAT MAKES IT DISTINCT?", "What perspective, experience or quality makes this brand recognisably its own?"],
        ["promise", "THE BRAND PROMISE", "What can people consistently expect from this brand?"]
      ]},
      { id: "identity", label: "BRAND IDENTITY", title: "Give the brand its character.", description: "Define how the brand looks, sounds and feels.", fields: [
        ["personality", "BRAND PERSONALITY", "Choose the qualities and character the brand should express."],
        ["voice", "VOICE & LANGUAGE", "How should the brand speak? What words, tone or expressions belong to it?"],
        ["values", "CORE VALUES", "What principles guide decisions and behaviour?"],
        ["visuals", "VISUAL DIRECTION", "Colours, typography, symbols, imagery and references."]
      ]},
      { id: "offers", label: "OFFERS & POSITIONING", title: "Shape what the brand brings to the world.", description: "Connect the identity to clear products, services and value.", fields: [
        ["offers", "PRODUCTS & SERVICES", "What will the brand offer? Describe each idea, even if it is still developing."],
        ["positioning", "POSITIONING", "Where does it belong in the market and what makes it the right choice?"],
        ["pricing", "PRICING & VALUE", "Initial pricing thoughts, packages or levels of value."],
        ["message", "CORE MESSAGE", "What is the one idea people should remember?"]
      ]},
      { id: "launch", label: "BRAND LAUNCH", title: "Prepare the first expression.", description: "Gather the pieces needed to introduce the brand.", fields: [
        ["launch", "FIRST LAUNCH IDEAS", "What should be ready for the first public introduction?"],
        ["channels", "WHERE WILL PEOPLE FIND IT?", "Website, social channels, events, partnerships or other places."],
        ["notes", "PROJECT NOTES", "Decisions, questions and next steps."]
      ]}
    ]
  },
  media: {
    eyebrow: "MEDIA CREATOR™",
    intro: "Develop a video, podcast, audio piece or campaign from the first concept to a shareable production plan.",
    sections: [
      { id: "concept", label: "THE CONCEPT", title: "Give the story a centre.", description: "Clarify what you are making and why someone should experience it.", fields: [
        ["format", "WHAT ARE YOU CREATING?", "Video, podcast, audio, documentary, series, campaign or another format?"],
        ["concept", "THE CENTRAL IDEA", "Describe the concept in a few sentences."],
        ["audience", "WHO IS IT FOR?", "Who do you want to reach and what will matter to them?"],
        ["message", "THE KEY MESSAGE", "What should the audience feel, understand or remember?"]
      ]},
      { id: "story", label: "SCRIPT & STORY", title: "Shape the flow.", description: "Build the narrative, sequence or spoken content.", fields: [
        ["opening", "OPENING / HOOK", "How will you invite people into the experience?"],
        ["structure", "STORY STRUCTURE", "List the main parts, scenes, segments or talking points in order."],
        ["script", "SCRIPT / SPOKEN WORD", "Write the narration, dialogue, interview questions or voice-over."],
        ["ending", "ENDING & NEXT STEP", "How should the piece conclude? Is there an invitation or call to action?"]
      ]},
      { id: "production", label: "PRODUCTION PLAN", title: "Prepare the production.", description: "Capture the practical elements needed to make it real.", fields: [
        ["visuals", "VISUALS & SHOTS", "Describe locations, scenes, camera ideas, imagery or graphics."],
        ["audio", "SOUND & MUSIC DIRECTION", "Voice, atmosphere, sound effects and music requirements."],
        ["assets", "PEOPLE & ASSETS", "Who or what is needed? List footage, images, equipment and contributors."],
        ["distribution", "PUBLISHING & DISTRIBUTION", "Where will this be published and how will people discover it?"],
        ["notes", "PROJECT NOTES", "Production decisions, questions and next steps."]
      ]}
    ]
  },
  design: {
    eyebrow: "DESIGN CREATOR™",
    intro: "Turn a visual idea into a considered design brief, a clear creative direction and a set of deliverables.",
    sections: [
      { id: "brief", label: "DESIGN BRIEF", title: "Define what the design must do.", description: "A strong design begins with purpose, context and the people who will use it.", fields: [
        ["purpose", "WHAT ARE WE DESIGNING?", "Poster, presentation, logo, illustration, social post, document or another visual piece?"],
        ["goal", "WHAT SHOULD IT ACHIEVE?", "What should the design communicate or help someone do?"],
        ["audience", "WHO WILL SEE OR USE IT?", "Describe the audience and where they will encounter the design."],
        ["message", "THE MAIN MESSAGE", "What should be immediately understood?"]
      ]},
      { id: "direction", label: "VISUAL DIRECTION", title: "Set the visual language.", description: "Describe the atmosphere and visual choices that will make the work coherent.", fields: [
        ["mood", "MOOD & ATMOSPHERE", "Elegant, playful, minimal, organic, bold, calm or another direction? Explain."],
        ["palette", "COLOURS & MATERIALS", "Colour palette, textures, materials and finishes."],
        ["references", "INSPIRATION & REFERENCES", "Describe references or attach them later when asset support is available."],
        ["layout", "COMPOSITION & CONTENT", "What must be included? How should the information or elements be arranged?"]
      ]},
      { id: "delivery", label: "DELIVERABLES", title: "Prepare the final formats.", description: "Think about where the design will live and what files will be needed.", fields: [
        ["formats", "SIZES & FORMATS", "Print, web, mobile, presentation, social formats or dimensions."],
        ["variants", "VERSIONS & VARIATIONS", "Do you need alternate languages, sizes, colourways or layouts?"],
        ["requirements", "TECHNICAL REQUIREMENTS", "Print specifications, accessibility, file types or platform constraints."],
        ["notes", "PROJECT NOTES", "Decisions, feedback and next steps."]
      ]}
    ]
  },
  other: {
    eyebrow: "CREATIVE WORKSPACE™",
    intro: "A flexible space for an idea that does not fit a single category. Give it structure as it becomes clearer.",
    sections: [
      { id: "foundation", label: "THE FOUNDATION", title: "Start with what you know.", description: "Your idea does not need to be fully formed to begin.", fields: [
        ["idea", "WHAT WOULD YOU LIKE TO CREATE?", "Describe the idea in your own words."],
        ["purpose", "WHY DOES IT MATTER?", "What makes you want to bring this into the world?"],
        ["audience", "WHO IS IT FOR?", "Who might use, experience or benefit from it?"],
        ["outcome", "WHAT WOULD SUCCESS LOOK LIKE?", "What should exist or become possible when it is complete?"]
      ]},
      { id: "shape", label: "SHAPE THE IDEA", title: "Give the idea a form.", description: "Explore the parts, resources and steps that may be needed.", fields: [
        ["elements", "IMPORTANT ELEMENTS", "What pieces, materials, content or experiences belong in it?"],
        ["resources", "RESOURCES & SUPPORT", "What knowledge, people, tools or materials might help?"],
        ["milestones", "POSSIBLE MILESTONES", "What are the first few meaningful steps?"]
      ]},
      { id: "notes", label: "PROJECT NOTES", title: "Keep your thinking together.", description: "Collect questions, decisions and discoveries as the idea evolves.", fields: [
        ["notes", "IDEAS, DECISIONS & NEXT STEPS", "Add anything you want to remember."]
      ]}
    ]
  }
};

function ProjectWorkspace({ project, onUpdate, onClose }) {
  const navigate = useNavigate();
  const config = CREATOR_WORKSPACE_CONFIG[project.type] || CREATOR_WORKSPACE_CONFIG.other;
  const workspace = project.workspace || {};
  const legacyWorkspaceValues = {
    problem: workspace.purpose,
    idea: workspace.purpose,
    concept: workspace.purpose,
    purpose: workspace.purpose,
    promise: workspace.outcome,
    features: workspace.requirements,
    elements: workspace.requirements,
    audience: workspace.audience,
    notes: workspace.notes
  };
  const readField = id => workspace[id] ?? legacyWorkspaceValues[id] ?? "";
  const [activeSectionId, setActiveSectionId] = useState(config.sections[0].id);
  const [activeStage, setActiveStage] = useState(project.stage || "idea");
  const activeSection = config.sections.find(section => section.id === activeSectionId) || config.sections[0];

  function updateField(fieldId, value) {
    onUpdate({ workspace: { ...workspace, [fieldId]: value } });
  }

  function changeStage(stage) {
    setActiveStage(stage);
    const stageSection = {
      idea: 0,
      structure: 1,
      create: 2,
      refine: Math.min(2, config.sections.length - 1),
      publish: config.sections.length - 1,
      grow: config.sections.length - 1
    }[stage] ?? 0;
    setActiveSectionId(config.sections[stageSection].id);
    onUpdate({ stage });
  }

  function exportWorkspace() {
    const lines = [project.title, config.eyebrow, "", project.brief || "", ""];
    config.sections.forEach(section => {
      lines.push(section.label, section.title, "");
      section.fields.forEach(([id, label]) => {
        lines.push(label, readField(id) || "", "");
      });
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-creation") + "-project.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="studio-project-workspace studio-specialist-workspace" aria-labelledby="studio-project-workspace-title">
      <div className="studio-project-workspace-topbar">
        <div>
          <span className="studio-section-eyebrow">{config.eyebrow} · YOUR CREATIVE SPACE</span>
          <h2 id="studio-project-workspace-title">{project.title}</h2>
          <p>{config.intro}</p>
        </div>
        <button type="button" className="studio-secondary-button" onClick={onClose}>← BACK TO MY CREATIONS</button>
      </div>

      <div className="studio-workspace-stage-panel">
        <span className="studio-section-eyebrow">YOUR CREATION PATH</span>
        <div className="studio-workspace-stage-list">
          {STUDIO_STAGES.map((stage, index) => (
            <button type="button" key={stage.id} className={"studio-workspace-stage " + (activeStage === stage.id ? "is-active" : "")} onClick={() => changeStage(stage.id)}>
              <span>0{index + 1}</span><strong>{stage.label}</strong>
            </button>
          ))}
        </div>
        <p className="studio-workspace-stage-hint">Move through each stage at your own pace. Your work saves automatically in this browser.</p>
      </div>

      {project.sourceArchive && (
        <div className="studio-source-origin" role="note">
          <span className="studio-section-eyebrow">SOURCE FILE · ORIGINAL PRESERVED</span>
          <strong>{project.sourceArchive.name}</strong>
          <p>This is a separate project linked to your archived original. The source file remains unchanged. A dedicated editor for this media type is still in development.</p>
          <button type="button" className="studio-secondary-button" onClick={() => navigate("/world/library")}>RETURN TO MY CREATIVE ARCHIVE →</button>
        </div>
      )}
      <div className="studio-specialist-layout">
        <aside className="studio-specialist-sidebar">
          <span className="studio-section-eyebrow">YOUR WORKSPACE</span>
          <div className="studio-specialist-nav">
            {config.sections.map((section, index) => (
              <button type="button" key={section.id} className={"studio-specialist-nav-item " + (activeSection.id === section.id ? "is-active" : "")} onClick={() => setActiveSectionId(section.id)}>
                <span>{String(index + 1).padStart(2, "0")}</span><strong>{section.label}</strong><span className="studio-specialist-nav-arrow">→</span>
              </button>
            ))}
          </div>
          <button type="button" className="studio-export-button studio-specialist-export" onClick={exportWorkspace}>↓ EXPORT PROJECT (.TXT)</button>
          <div className="studio-workspace-save"><span className="studio-save-dot" /> SAVED AUTOMATICALLY</div>
        </aside>

        <div className="studio-specialist-editor">
          <div className="studio-workspace-section studio-specialist-section">
            <span className="studio-section-eyebrow">{activeSection.label}</span>
            <h3>{activeSection.title}</h3>
            <p className="studio-specialist-description">{activeSection.description}</p>
            <div className="studio-specialist-fields">
              {activeSection.fields.map(([id, label, placeholder]) => (
                <label className="studio-field" key={id}>
                  <span>{label}</span>
                  <textarea rows={id === "script" || id === "notes" || id === "structure" ? 9 : 4} value={readField(id)} onChange={event => updateField(id, event.target.value)} placeholder={placeholder} />
                </label>
              ))}
            </div>
          </div>
          <div className="studio-specialist-footer">
            <span>SECTION {config.sections.findIndex(section => section.id === activeSection.id) + 1} OF {config.sections.length}</span>
            <div>
              <button type="button" className="studio-secondary-button" disabled={config.sections.findIndex(section => section.id === activeSection.id) === 0} onClick={() => setActiveSectionId(config.sections[Math.max(0, config.sections.findIndex(section => section.id === activeSection.id) - 1)].id)}>← PREVIOUS</button>
              <button type="button" className="studio-primary-button" disabled={config.sections.findIndex(section => section.id === activeSection.id) === config.sections.length - 1} onClick={() => setActiveSectionId(config.sections[Math.min(config.sections.length - 1, config.sections.findIndex(section => section.id === activeSection.id) + 1)].id)}>NEXT SECTION →</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export default function BlinkitaStudio() {
  const location = useLocation();
  const [projects, setProjects] = useState(() => StudioProjects.list());
  const [form, setForm] = useState(EMPTY_FORM);
  const [showCreator, setShowCreator] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [pdfStartBusy, setPdfStartBusy] = useState(false);
  const [pdfStartNotice, setPdfStartNotice] = useState("");
  const [openProjectId, setOpenProjectId] = useState(() => location.state?.openProjectId || null);

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter(project =>
      [project.title, project.brief, project.type, project.stage]
        .some(value => String(value || "").toLowerCase().includes(query))
    );
  }, [projects, search]);

  function refreshProjects() {
    setProjects(StudioProjects.list());
  }

  function updateProject(projectId, updates) {
    const updated = StudioProjects.update(projectId, updates);
    if (!updated) {
      setNotice("Your browser could not save this change. Check available storage and export a backup before continuing.");
      return false;
    }
    refreshProjects();
    setNotice("");
    return true;
  }

  function createProject(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const project = StudioProjects.create(form);
    if (!project) {
      setNotice("Your browser could not save this project. Check available storage or browser privacy settings, then try again.");
      return;
    }
    refreshProjects();
    setForm(EMPTY_FORM);
    setShowCreator(false);
    setOpenProjectId(project.id);
    setNotice("Your project has been saved in this browser.");
    window.setTimeout(() => setNotice(""), 4200);
  }

  async function createBookFromPdf(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPdfStartBusy(true);
    setPdfStartNotice("Preparing your PDF and creating an editable book workspace...");
    try {
      const parsed = await importPdfAsChapters(file);
      const saved = await CreativeArchive.addFiles([file], {
        tags: "book source PDF",
        description: "Original PDF preserved as the source for a new Book Creator project."
      });
      if (!saved[0]?.ok) throw new Error("The PDF could not be preserved in My Creative Archive. Check available browser storage and try again.");
      const asset = saved[0].asset;
      const project = StudioProjects.create({
        title: parsed.title,
        type: "book",
        brief: "Imported from " + file.name + ". The original PDF is preserved in My Creative Archive.",
        sourceArchiveAsset: asset
      });
      if (!project) throw new Error("The PDF is preserved, but the book workspace could not be created. Check available browser storage and try again.");
      const updated = StudioProjects.update(project.id, {
        book: {
          ...project.book,
          chapters: parsed.chapters,
          sourceImport: {
            type: "pdf",
            name: file.name,
            pageCount: parsed.pageCount,
            extractedCharacters: parsed.extractedCharacters,
            importedAt: new Date().toISOString()
          }
        }
      });
      if (!updated) {
        StudioProjects.remove(project.id);
        throw new Error("The book workspace could not save the extracted manuscript. Your original PDF remains in My Creative Archive.");
      }
      refreshProjects();
      setShowCreator(false);
      setOpenProjectId(project.id);
      setNotice("");
      setPdfStartNotice("");
    } catch (error) {
      setPdfStartNotice(error.message || "The PDF could not be converted into a book. Please try another file.");
    } finally {
      setPdfStartBusy(false);
      event.target.value = "";
    }
  }

  function advanceProject(project) {
    const currentIndex = STUDIO_STAGES.findIndex(stage => stage.id === project.stage);
    const nextStage = STUDIO_STAGES[Math.min(currentIndex + 1, STUDIO_STAGES.length - 1)];
    if (!nextStage || nextStage.id === project.stage) return;
    updateProject(project.id, { stage: nextStage.id });
  }

  function removeProject(project) {
    if (!window.confirm(`Delete “${project.title}” from this browser?`)) return;
    const removed = StudioProjects.remove(project.id);
    if (!removed) {
      setNotice("The project could not be removed from this browser. No changes were made.");
      return;
    }
    if (openProjectId === project.id) setOpenProjectId(null);
    refreshProjects();
  }

  const openProject = projects.find(project => project.id === openProjectId);

  return (
    <main className="blinkita-studio">
      <section className="studio-header">
        <div className="studio-kicker">BLINKITA STUDIO™ · YOUR CREATIVE SPACE</div>
        <h1>CREATE ANYTHING.</h1>
        <p>Bring an idea. BLINKITA Studio gives it a place to grow, from the first thought to a creation ready to share with the world.</p>
      </section>

      {openProject ? (
        openProject.type === "book" ? (
          <BookWorkspace
            key={openProject.id}
            project={openProject}
            onUpdate={updates => updateProject(openProject.id, updates)}
            onClose={() => setOpenProjectId(null)}
          />
        ) : (
          <ProjectWorkspace
            key={openProject.id}
            project={openProject}
            onUpdate={updates => updateProject(openProject.id, updates)}
            onClose={() => setOpenProjectId(null)}
          />
        )
      ) : (
        <>
          <section className="studio-start-panel" aria-labelledby="studio-start-title">
            <div className="studio-start-copy">
              <span className="studio-section-eyebrow">YOUR NEXT CREATION STARTS HERE</span>
              <h2 id="studio-start-title">What would you like to bring to life?</h2>
              <p>You do not need to know the process yet. Start with what you have in mind. You can shape the details as your project grows.</p>
            </div>
            <div className="studio-start-actions">
              <button type="button" className="studio-primary-button" onClick={() => setShowCreator(value => !value)}>
                {showCreator ? "CLOSE PROJECT SETUP" : "＋ CREATE FROM SCRATCH"}
              </button>
              <label className={`studio-pdf-import-button ${pdfStartBusy ? "is-busy" : ""}`}>
                {pdfStartBusy ? "IMPORTING PDF..." : "↑ I HAVE A PDF · MAKE IT A BOOK"}
                <input type="file" accept=".pdf,application/pdf" disabled={pdfStartBusy} onChange={createBookFromPdf} />
              </label>
            </div>
          </section>

          {showCreator && (
            <form className="studio-project-form" onSubmit={createProject}>
              <div className="studio-form-heading">
                <span className="studio-section-eyebrow">BEGIN WITH YOUR IDEA</span>
                <h2>Give your project a starting point.</h2>
                <p>This creates a saved project space. You can return to it and develop the idea over time.</p>
              </div>
              <label className="studio-field">
                <span>WHAT DO YOU WANT TO CREATE?</span>
                <input value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="Give your creation a working title" maxLength={100} required />
              </label>
              <fieldset className="studio-type-fieldset">
                <legend>CHOOSE A CREATION TYPE</legend>
                <div className="studio-type-grid">
                  {STUDIO_CREATION_TYPES.map(type => (
                    <button type="button" key={type.id} className={`studio-type-option ${form.type === type.id ? "is-selected" : ""}`} onClick={() => setForm(current => ({ ...current, type: type.id }))} aria-pressed={form.type === type.id}>
                      <span className="studio-type-icon" aria-hidden="true">{type.icon}</span>
                      <span className="studio-type-label">{type.label}</span>
                      <span className="studio-type-description">{type.description}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="studio-field">
                <span>TELL US A LITTLE ABOUT YOUR IDEA</span>
                <textarea value={form.brief} onChange={event => setForm(current => ({ ...current, brief: event.target.value }))} placeholder="What is it about? Who is it for? What would you love it to become? Start anywhere..." rows={4} maxLength={3000} />
              </label>
              <div className="studio-form-actions">
                <button type="button" className="studio-secondary-button" onClick={() => setShowCreator(false)}>CANCEL</button>
                <button type="submit" className="studio-primary-button">SAVE MY PROJECT <span>→</span></button>
              </div>
            </form>
          )}

          {pdfStartNotice && <p className="studio-save-notice" role="status">{pdfStartNotice}</p>}

          <section className="studio-process" aria-labelledby="studio-process-title">
            <div className="studio-section-heading">
              <span className="studio-section-eyebrow">A CLEAR PATH FROM IDEA TO IMPACT</span>
              <h2 id="studio-process-title">One creative journey.</h2>
            </div>
            <div className="studio-process-grid">
              {STUDIO_STAGES.map((stage, index) => (
                <div className="studio-process-step" key={stage.id}>
                  <span className="studio-process-number">0{index + 1}</span>
                  <strong>{stage.label}</strong>
                  <p>{stage.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="studio-projects" aria-labelledby="studio-projects-title">
            <div className="studio-projects-heading">
              <div>
                <span className="studio-section-eyebrow">YOUR WORK · YOUR CONTINUING STORY</span>
                <h2 id="studio-projects-title">My creations</h2>
                <p>Your projects stay together here, ready for you to return and continue.</p>
              </div>
              <span className="studio-project-count">{projects.length} {projects.length === 1 ? "PROJECT" : "PROJECTS"}</span>
            </div>
            {notice && <p className="studio-save-notice" role="status">{notice}</p>}
            {projects.length > 0 && <input className="studio-project-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search your projects..." aria-label="Search your projects" />}
            {visibleProjects.length > 0 ? (
              <div className="studio-project-list">
                {visibleProjects.map(project => {
                  const stage = STUDIO_STAGES.find(item => item.id === project.stage) || STUDIO_STAGES[0];
                  const type = STUDIO_CREATION_TYPES.find(item => item.id === project.type);
                  const stageIndex = STUDIO_STAGES.findIndex(item => item.id === stage.id);
                  return (
                    <article className="studio-project-card" key={project.id}>
                      <div className="studio-project-card-top">
                        <span className="studio-project-type">{type?.icon || "✧"} {type?.label || "CREATION"}</span>
                        <span className="studio-project-stage">{stage.label}</span>
                      </div>
                      <h3>{project.title}</h3>
                      {project.brief && <p className="studio-project-brief">{project.brief}</p>}
                      <div className="studio-project-progress" aria-label={`Project stage: ${stage.label}`}>
                        {STUDIO_STAGES.map((item, index) => <span key={item.id} className={index <= stageIndex ? "is-complete" : ""} />)}
                      </div>
                      <div className="studio-project-card-bottom">
                        <small>Updated {new Date(project.updatedAt).toLocaleDateString()}</small>
                        <div className="studio-project-actions">
                          <button type="button" className="studio-text-button" onClick={() => setOpenProjectId(project.id)}>{project.type === "book" ? "OPEN BOOK CREATOR" : "OPEN PROJECT WORKSPACE"} →</button>
                          {stageIndex < STUDIO_STAGES.length - 1 && <button type="button" className="studio-text-button" onClick={() => advanceProject(project)}>MOVE TO {STUDIO_STAGES[stageIndex + 1].label} →</button>}
                          <button type="button" className="studio-delete-button" onClick={() => removeProject(project)}>DELETE</button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="studio-empty-state">
                <span aria-hidden="true">✧</span>
                <h3>{projects.length ? "No matching creations." : "Your creative space is ready."}</h3>
                <p>{projects.length ? "Try another search term." : "Your first idea does not need to be complete. Give it a name and let it take shape."}</p>
                {!projects.length && <button type="button" className="studio-primary-button" onClick={() => setShowCreator(true)}>BEGIN WITH AN IDEA →</button>}
              </div>
            )}
          </section>
          <p className="studio-foundation-note">Projects are saved in this browser. Book projects can now publish a reading edition to your Library, download a standalone HTML edition and a JSON backup, or print / save as PDF. Cloud sync, advanced page-level editing, drag-and-drop cover layout, EPUB export and connected checkout are still in development.</p>
        </>
      )}
    </main>
  );
}
