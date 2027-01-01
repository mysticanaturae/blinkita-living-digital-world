import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BlinkitaLibrary.css";
import ExpandableSection from "../shared/ExpandableSection";
import { LibraryBooks } from "../../core/library/LibraryBooks";
import { CreativeArchive } from "../../core/library/CreativeArchive";
import { StudioProjects } from "../../core/studio/StudioProjects";
import { importPdfAsChapters } from "../../core/studio/PdfBookImport";

const libraryPaths = [
  {
    id: "explore",
    icon: "✦",
    title: "EXPLORE THE ACADEMY",
    description: "Learn through the thirteen connected knowledge domains and discover published lessons.",
    action: "OPEN ACADEMY",
    route: "/world/academy"
  },
  {
    id: "method",
    icon: "∞",
    title: "BLINKITA METHOD™",
    description: "Explore the principles, frameworks and evolving knowledge of the Blinkita Method™.",
    action: "EXPLORE THE METHOD",
    route: "/world/method"
  },
  {
    id: "cards",
    icon: "◇",
    title: "LIVING CARDS™",
    description: "Discover the reflective cards and creative prompts used to explore ideas and build living worlds.",
    action: "OPEN WORLD BUILDER",
    route: "/world/world-builder"
  },
  {
    id: "worlds",
    icon: "◌",
    title: "LIVING WORLDS™",
    description: "Discover knowledge, experiences and creations emerging from connected living worlds.",
    action: "EXPLORE WORLDS",
    route: "/world/living-worlds"
  },
  {
    id: "time",
    icon: "◷",
    title: "TIME & TZOLK'IN",
    description: "Explore living time, cycles, Tzolk'in and the intelligence of the day.",
    action: "EXPLORE TIME",
    route: "/world/timeline"
  }
];

async function downloadBookBackup(book) {
  const backup = await LibraryBooks.exportBackup(book);
  if (!backup) return;
  const blob = new Blob([backup.content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = backup.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadReadingEdition(book) {
  const edition = await LibraryBooks.exportHtml(book);
  if (!edition) return;
  const blob = new Blob([edition.content], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = edition.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BlinkitaLibrary() {
  const navigate = useNavigate();
  const [books, setBooks] = useState(() => LibraryBooks.list());
  const [activeBookId, setActiveBookId] = useState(null);
  const [notice, setNotice] = useState("");
  const [archiveItems, setArchiveItems] = useState([]);
  const [archiveNotice, setArchiveNotice] = useState("");
  const [activeAsset, setActiveAsset] = useState(null);
  const [assetUrl, setAssetUrl] = useState("");
  const [archiveFilter, setArchiveFilter] = useState("all");
  const [bookImageUrls, setBookImageUrls] = useState({});
  const [aiBusyAssetId, setAiBusyAssetId] = useState(null);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    let active = true;
    CreativeArchive.list().then(items => { if (active) setArchiveItems(items); })
      .catch(error => { if (active) setArchiveNotice(error.message || "The archive could not be opened in this browser."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    let url = "";
    if (!activeAsset) { setAssetUrl(""); return undefined; }
    CreativeArchive.get(activeAsset.id).then(record => {
      if (!active || !record?.blob) return;
      url = URL.createObjectURL(record.blob);
      setAssetUrl(url);
    }).catch(error => setArchiveNotice(error.message || "This file could not be opened."));
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [activeAsset]);

  const activeBook = books.find(book => book.id === activeBookId) || null;

  useEffect(() => {
    let active = true;
    const refs = activeBook ? [activeBook.coverImage, activeBook.backCoverImage, ...(activeBook.chapters || []).map(chapter => chapter.image)].filter(Boolean) : [];
    const ids = [...new Set(refs.map(item => item.assetId).filter(Boolean))];
    const urls = {};
    Promise.all(ids.map(async id => {
      const record = await CreativeArchive.get(id);
      if (record?.blob) urls[id] = URL.createObjectURL(record.blob);
    })).then(() => { if (active) setBookImageUrls(urls); else Object.values(urls).forEach(URL.revokeObjectURL); });
    return () => { active = false; Object.values(urls).forEach(URL.revokeObjectURL); };
  }, [activeBook]);

  function refreshBooks() {
    setBooks(LibraryBooks.list());
  }

  async function importBookBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      const result = await LibraryBooks.importBackup(payload);
      if (!result.ok) {
        const messages = {
          "invalid-backup": "This file is not a valid BLINKITA book backup.",
          "empty-manuscript": "The backup does not contain any chapter text.",
          "storage-unavailable": "The browser could not save this book. Check available storage and try again."
        };
        setNotice(messages[result.reason] || "The book could not be imported.");
      } else {
        refreshBooks();
        setActiveBookId(result.book.id);
        setNotice((result.updated ? "The existing Library edition has been updated from your backup." : "Your book backup has been restored to this Library.") + (result.imagesMissing ? ` ${result.imagesMissing} image(s) could not be restored.` : result.imagesRestored ? ` ${result.imagesRestored} image(s) restored.` : ""));
      }
    } catch {
      setNotice("The selected file could not be read as a valid book backup.");
    } finally {
      event.target.value = "";
    }
  }

  async function importArchiveFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setArchiveNotice(`Importing ${files.length} file(s)...`);
    try {
      const results = await CreativeArchive.addFiles(files);
      const succeeded = results.filter(item => item.ok).length;
      const failed = results.filter(item => !item.ok);
      setArchiveItems(await CreativeArchive.list());
      setArchiveNotice(failed.length
        ? `${succeeded} file(s) imported. ${failed.length} could not be stored. Files over 250 MB are not accepted; check available browser storage for other failures.`
        : `${succeeded} file(s) added to your Creative Archive on this device.`);
    } catch (error) {
      setArchiveNotice(error.message || "The Creative Archive could not access browser storage.");
    } finally {
      event.target.value = "";
    }
  }

  async function analyseArchiveBook(asset) {
    if (aiBusyAssetId) return;
    setAiBusyAssetId(asset.id);
    setAiError("");
    setArchiveNotice(`Reading “${asset.name}” and preparing its Book Intelligence Profile...`);
    try {
      const record = await CreativeArchive.get(asset.id);
      if (!record?.blob) throw new Error("The original PDF could not be found in this browser.");
      const pdfFile = new File([record.blob], record.name, { type: record.type || "application/pdf" });
      const extracted = await importPdfAsChapters(pdfFile);
      const response = await fetch("/api/book-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "prepare",
          book: {
            title: extracted.title,
            author: "",
            language: "Detect the language from the manuscript and preserve it in all outputs.",
            chapters: extracted.chapters.map((chapter, index) => ({
              id: chapter.id || `archive-chapter-${index + 1}`,
              title: chapter.title || `Section ${index + 1}`,
              content: chapter.draft || ""
            }))
          }
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The AI Book Assistant could not analyse this PDF.");
      const bookIntelligence = {
        profile: result.draft.profile,
        fields: result.draft.fields,
        marketing: result.draft.marketing,
        chapterPurposes: result.draft.chapterPurposes,
        evidence: result.draft.evidence,
        needsAuthorInput: result.draft.needsAuthorInput,
        source: { pageCount: extracted.pageCount, extractedCharacters: extracted.extractedCharacters, analysisPasses: result.analysisPasses || 1 },
        preparedAt: new Date().toISOString()
      };
      await CreativeArchive.update(asset.id, { bookIntelligence });
      const refreshed = await CreativeArchive.list();
      setArchiveItems(refreshed);
      setActiveAsset(refreshed.find(item => item.id === asset.id) || asset);
      setArchiveNotice(`AI analysis completed for “${asset.name}”. The original PDF remains unchanged in your Creative Archive.`);
    } catch (error) {
      const message = error.message || "The book could not be analysed. Your original PDF remains unchanged.";
      setAiError(message);
      setArchiveNotice(message);
    } finally {
      setAiBusyAssetId(null);
    }
  }

  function createStudioProjectFromAsset(asset) {
    const baseTitle = asset.name.replace(/\\.[^.]+$/, "");
    const type = asset.category === "audio" || asset.category === "video" ? "media"
      : asset.category === "image" ? "design"
      : asset.category === "document" ? "book" : "other";
    const project = StudioProjects.create({
      title: `Develop: ${baseTitle}`,
      type,
      brief: `Created from Creative Archive source: ${asset.name}. Original file remains in My Creative Archive. Source archive ID: ${asset.id}.\\n\\nNext step: review the source, define the intended outcome, and create a new version while preserving the original.`,
      sourceArchiveAsset: asset
    });
    if (!project) {
      setArchiveNotice("The Studio project could not be created. Check browser storage and try again.");
      return;
    }
    navigate("/world/studio", { state: { openProjectId: project.id, sourceArchiveAssetId: asset.id } });
  }

  async function removeArchiveAsset(asset) {
    if (!window.confirm(`Remove “${asset.name}” from your Creative Archive on this device?`)) return;
    try {
      await CreativeArchive.remove(asset.id);
      setArchiveItems(await CreativeArchive.list());
      if (activeAsset?.id === asset.id) setActiveAsset(null);
      setArchiveNotice("The file has been removed from this browser's archive. Your original file elsewhere is unchanged.");
    } catch (error) {
      setArchiveNotice(error.message || "The file could not be removed.");
    }
  }

  async function downloadArchiveAsset(asset) {
    const record = await CreativeArchive.get(asset.id);
    if (!record?.blob) {
      setArchiveNotice("The original file could not be found in this browser.");
      return;
    }
    const url = URL.createObjectURL(record.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = record.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const visibleArchiveItems = archiveFilter === "all"
    ? archiveItems
    : archiveItems.filter(item => item.category === archiveFilter);

  function removeBook(book) {
    if (!window.confirm(`Remove “${book.title}” from this browser's Library?`)) return;
    const saved = LibraryBooks.remove(book.id);
    if (!saved) {
      setNotice("The book could not be removed from this browser.");
      return;
    }
    setActiveBookId(null);
    refreshBooks();
    setNotice("The book has been removed from this browser's Library. Your original Studio project is unchanged.");
  }

  return (
    <main className="blinkita-library">
      <section className="library-header">
        <div className="library-kicker">BLINKITA LIBRARY™</div>
        <h1>A LIVING LIBRARY</h1>
        <p>A place to revisit knowledge, read digital editions and discover the creations emerging across the BLINKITA ecosystem.</p>
      </section>

      <section className="library-archive" aria-labelledby="library-archive-title">
        <div className="library-bookshelf-heading">
          <div>
            <span className="library-section-eyebrow">MY CREATIVE ARCHIVE</span>
            <h2 id="library-archive-title">Bring your creative history together</h2>
            <p>Import the work you have already created: PDFs, documents, images, audio, music, video, presentations, spreadsheets, project files and more. Keep the original files together in one personal collection.</p>
          </div>
          <div className="library-bookshelf-actions">
            <input id="library-archive-input" className="library-import-input" type="file" multiple accept="*/*" onChange={importArchiveFiles} />
            <label className="library-import-button" htmlFor="library-archive-input">↑ IMPORT MY FILES</label>
          </div>
        </div>
        <div className="library-archive-guidance">
          <span>PDF & DOCUMENTS</span><span>AUDIO & MUSIC</span><span>VIDEO</span><span>IMAGES</span><span>PRESENTATIONS</span><span>SPREADSHEETS</span><span>PROJECT FILES</span>
        </div>
        {archiveNotice && <p className="library-notice" role="status">{archiveNotice}</p>}
        <div className="library-archive-toolbar">
          <span>{archiveItems.length} {archiveItems.length === 1 ? "FILE" : "FILES"} IN YOUR ARCHIVE</span>
          <select aria-label="Filter archive files" value={archiveFilter} onChange={event => setArchiveFilter(event.target.value)}>
            <option value="all">All files</option>
            <option value="document">Documents & PDF</option>
            <option value="audio">Audio & music</option>
            <option value="video">Video</option>
            <option value="image">Images</option>
            <option value="presentation">Presentations</option>
            <option value="spreadsheet">Spreadsheets</option>
            <option value="archive">Compressed archives</option>
            <option value="other">Other files</option>
          </select>
        </div>
        {visibleArchiveItems.length ? (
          <div className="library-archive-grid">
            {visibleArchiveItems.map(asset => (
              <article className="library-archive-card" key={asset.id}>
                <span className="library-archive-icon" aria-hidden="true">{asset.category === "audio" ? "♫" : asset.category === "video" ? "▶" : asset.category === "image" ? "▧" : asset.category === "document" ? "▤" : "◇"}</span>
                <span className="library-section-eyebrow">{asset.category.toUpperCase()} · {(asset.size / 1048576).toFixed(2)} MB</span>
                <h3 title={asset.name}>{asset.name}</h3>
                <p>{new Date(asset.createdAt).toLocaleDateString()} · {asset.type || "File type not identified"}</p>
                <div className="library-archive-actions">
                  <button type="button" onClick={() => setActiveAsset(asset)}>OPEN / PREVIEW</button>
                  {(asset.type === "application/pdf" || asset.name.toLowerCase().endsWith(".pdf")) && <button type="button" onClick={() => analyseArchiveBook(asset)} disabled={Boolean(aiBusyAssetId)}>{aiBusyAssetId === asset.id ? "ANALYSING BOOK..." : asset.bookIntelligence ? "REGENERATE AI PROFILE" : "ANALYSE BOOK WITH AI"}</button>}
                  <button type="button" onClick={() => createStudioProjectFromAsset(asset)}>CREATE STUDIO PROJECT</button>
                  <button type="button" onClick={() => downloadArchiveAsset(asset)}>DOWNLOAD</button>
                  <button type="button" onClick={() => removeArchiveAsset(asset)}>REMOVE</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="library-empty-state library-archive-empty">
            <span aria-hidden="true">✧</span>
            <h3>Your creative history belongs here.</h3>
            <p>Bring in work from your computer, old projects and other platforms. Your files stay in their original formats.</p>
          </div>
        )}
        {activeAsset && (
          <div className="library-asset-viewer" role="dialog" aria-modal="true" aria-labelledby="library-asset-title">
            <div className="library-asset-viewer-top">
              <div><span className="library-section-eyebrow">MY CREATIVE ARCHIVE</span><h3 id="library-asset-title">{activeAsset.name}</h3></div>
              <button type="button" onClick={() => setActiveAsset(null)}>CLOSE ×</button>
            </div>
            {assetUrl && activeAsset.category === "audio" && <audio controls preload="metadata" src={assetUrl}>Audio playback is not supported by this browser.</audio>}
            {assetUrl && activeAsset.category === "video" && <video controls playsInline preload="metadata" src={assetUrl}>Video playback is not supported by this browser.</video>}
            {assetUrl && activeAsset.category === "document" && (activeAsset.type === "application/pdf" || activeAsset.name.toLowerCase().endsWith(".pdf")) && <iframe title={activeAsset.name} src={assetUrl} />}
            {assetUrl && activeAsset.category === "image" && <img src={assetUrl} alt={activeAsset.name} />}
            {assetUrl && !["audio", "video", "image"].includes(activeAsset.category) && !(activeAsset.type === "application/pdf" || activeAsset.name.toLowerCase().endsWith(".pdf")) && <p>This file is safely stored in its original format. Use Download to open it in a compatible application.</p>}
            {aiError && <p className="library-notice" role="alert">{aiError}</p>}
            {aiBusyAssetId === activeAsset.id && <p className="library-notice" role="status">The manuscript is being read and analysed. Keep this window open while the Book Intelligence Profile is prepared.</p>}
            {activeAsset.bookIntelligence && (
              <section className="library-book-intelligence" aria-label="AI Book Intelligence Profile">
                <span className="library-section-eyebrow">BLINKITA AI BOOK INTELLIGENCE</span>
                <h4>{activeAsset.bookIntelligence.profile?.title || activeAsset.name}</h4>
                <p>{activeAsset.bookIntelligence.profile?.summary || "A source-grounded understanding of this book."}</p>
                {activeAsset.bookIntelligence.marketing?.positioning && <p><strong>Positioning</strong><br />{activeAsset.bookIntelligence.marketing.positioning}</p>}
                {activeAsset.bookIntelligence.profile?.themes?.length > 0 && <div><strong>Core themes</strong><ul>{activeAsset.bookIntelligence.profile.themes.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                {activeAsset.bookIntelligence.marketing?.audienceSegments?.length > 0 && <div><strong>Reader groups</strong><ul>{activeAsset.bookIntelligence.marketing.audienceSegments.map((item, index) => <li key={index}><b>{item.name}</b>: {item.need}</li>)}</ul></div>}
                {activeAsset.bookIntelligence.marketing?.seoKeywords?.length > 0 && <div><strong>Search phrases</strong><p>{activeAsset.bookIntelligence.marketing.seoKeywords.join(" · ")}</p></div>}
                {activeAsset.bookIntelligence.marketing?.campaignAngles?.length > 0 && <div><strong>Campaign ideas</strong><ul>{activeAsset.bookIntelligence.marketing.campaignAngles.map((item, index) => <li key={index}><b>{item.angle}</b>: {item.hook}</li>)}</ul></div>}
                {activeAsset.bookIntelligence.marketing?.socialPosts?.length > 0 && <div><strong>Social content drafts</strong>{activeAsset.bookIntelligence.marketing.socialPosts.map((item, index) => <p key={index}><b>{item.platform}</b><br />{item.copy}</p>)}</div>}
                {activeAsset.bookIntelligence.marketing?.emailCampaign?.body && <div><strong>Email campaign draft</strong><p><b>{activeAsset.bookIntelligence.marketing.emailCampaign.subject}</b></p><p>{activeAsset.bookIntelligence.marketing.emailCampaign.body}</p></div>}
                {activeAsset.bookIntelligence.needsAuthorInput?.length > 0 && <div><strong>Needs your confirmation</strong><ul>{activeAsset.bookIntelligence.needsAuthorInput.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                <p className="library-ai-source-note">Analysed {activeAsset.bookIntelligence.source?.pageCount || "—"} pages · {activeAsset.bookIntelligence.source?.extractedCharacters?.toLocaleString?.() || "—"} extracted characters · {new Date(activeAsset.bookIntelligence.preparedAt).toLocaleString()}</p>
                <button type="button" onClick={() => analyseArchiveBook(activeAsset)} disabled={Boolean(aiBusyAssetId)}>{aiBusyAssetId === activeAsset.id ? "ANALYSING..." : "REGENERATE PROFILE"}</button>
              </section>
            )}
            <button type="button" className="library-export-button" onClick={() => downloadArchiveAsset(activeAsset)}>↓ DOWNLOAD ORIGINAL FILE</button>
          </div>
        )}
        <p className="library-storage-note">Archive files are stored privately in this browser on this device using local database storage and are not synchronised between devices. When you choose AI book analysis, extracted manuscript text is sent to the configured AI provider to prepare the profile and marketing drafts; the original PDF remains stored unchanged in your Archive. Keep your original files and independent backups. Files up to 250 MB each are accepted, subject to available browser storage.</p>
      </section>

      <section className="library-bookshelf" id="library-bookshelf" aria-labelledby="library-bookshelf-title">
        <div className="library-bookshelf-heading">
          <div>
            <span className="library-section-eyebrow">YOUR DIGITAL COLLECTION</span>
            <h2 id="library-bookshelf-title">My books & reading editions</h2>
            <p>Books published from BLINKITA Studio appear here, ready to read or export as a standalone digital edition.</p>
          </div>
          <div className="library-bookshelf-actions">
            <input id="library-book-backup-input" className="library-import-input" type="file" accept=".json,application/json" onChange={importBookBackup} />
            <label className="library-import-button" htmlFor="library-book-backup-input">↑ IMPORT BOOK BACKUP</label>
            <button type="button" className="library-studio-link" onClick={() => navigate("/world/studio")}>＋ CREATE A BOOK IN STUDIO</button>
          </div>
        </div>

        {notice && <p className="library-notice" role="status">{notice}</p>}

        {activeBook ? (
          <article className="library-reader" aria-labelledby="library-reader-title">
            <div className="library-reader-topbar">
              <button type="button" className="library-back-button" onClick={() => setActiveBookId(null)}>← BACK TO MY LIBRARY</button>
              <div className="library-reader-actions">
                <button type="button" className="library-export-button" onClick={() => downloadReadingEdition(activeBook)}>↓ DOWNLOAD HTML EDITION</button>
                <button type="button" className="library-export-button" onClick={() => downloadBookBackup(activeBook)}>↓ BACK UP BOOK (.JSON)</button>
                <button type="button" className="library-print-button" onClick={() => window.print()}>PRINT / SAVE AS PDF</button>
              </div>
            </div>
            <header className="library-reader-cover">
              <span className="library-section-eyebrow">BLINKITA · DIGITAL READING EDITION</span>
              {activeBook.coverImage?.assetId && bookImageUrls[activeBook.coverImage.assetId] && <img className="library-reader-cover-image" src={bookImageUrls[activeBook.coverImage.assetId]} alt={activeBook.title + " cover"} />}
              <h2 id="library-reader-title">{activeBook.title}</h2>
              {activeBook.subtitle && <p className="library-reader-subtitle">{activeBook.subtitle}</p>}
              {activeBook.author && <p className="library-reader-author">BY {activeBook.author}</p>}
              {activeBook.description && <p className="library-reader-description">{activeBook.description}</p>}
              {activeBook.copyright && <p className="library-reader-copyright">{activeBook.copyright}</p>}
              <small>{activeBook.chapters.length} {activeBook.chapters.length === 1 ? "CHAPTER" : "CHAPTERS"} · ADDED {new Date(activeBook.publishedAt).toLocaleDateString()}</small>
            </header>
            <nav className="library-reader-toc" aria-label="Book contents">
              <h3>Contents</h3>
              <ol>
                {activeBook.chapters.map((chapter, index) => (
                  <li key={chapter.id || index}><a href={`#library-chapter-${index + 1}`}>{chapter.title}</a></li>
                ))}
              </ol>
            </nav>
            <div className="library-reader-content">
              {activeBook.chapters.map((chapter, index) => (
                <section className="library-reader-chapter" id={`library-chapter-${index + 1}`} key={chapter.id || index}>
                  <span className="library-section-eyebrow">CHAPTER {String(index + 1).padStart(2, "0")}</span>
                  <h3>{chapter.title}</h3>
                  {chapter.purpose && <p className="library-reader-purpose">{chapter.purpose}</p>}
                  {chapter.image?.assetId && bookImageUrls[chapter.image.assetId] && <figure className="library-reader-chapter-image"><img src={bookImageUrls[chapter.image.assetId]} alt={chapter.imageCaption || chapter.title} />{chapter.imageCaption && <figcaption>{chapter.imageCaption}</figcaption>}</figure>}
                  <div className="library-reader-text">{chapter.content}</div>
                </section>
              ))}
            </div>
            {activeBook.backCoverImage?.assetId && bookImageUrls[activeBook.backCoverImage.assetId] && <img className="library-reader-back-image" src={bookImageUrls[activeBook.backCoverImage.assetId]} alt="Back cover artwork" />}
            {activeBook.backCoverText && <p className="library-reader-backcopy">{activeBook.backCoverText}</p>}
            <footer className="library-reader-footer">CREATED WITH BLINKITA STUDIO · YOUR KNOWLEDGE, KEPT ALIVE</footer>
            <div className="library-reader-manage">
              <button type="button" className="library-remove-button" onClick={() => removeBook(activeBook)}>REMOVE FROM MY LIBRARY</button>
              <small>Removing this reading edition does not delete the original Studio project.</small>
            </div>
          </article>
        ) : books.length ? (
          <div className="library-book-grid">
            {books.map(book => (
              <article className="library-book-card" key={book.id}>
                <span className="library-book-symbol" aria-hidden="true">✧</span>
                <span className="library-section-eyebrow">DIGITAL READING EDITION</span>
                <h3>{book.title}</h3>
                {book.subtitle && <p className="library-book-subtitle">{book.subtitle}</p>}
                {book.author && <p className="library-book-author">BY {book.author}</p>}
                <p className="library-book-meta">{book.chapters.length} {book.chapters.length === 1 ? "chapter" : "chapters"} · Updated {new Date(book.updatedAt).toLocaleDateString()}</p>
                <div className="library-book-actions">
                  <button type="button" className="library-open-book" onClick={() => { setActiveBookId(book.id); setNotice(""); }}>READ BOOK →</button>
                  <button type="button" className="library-export-button" onClick={() => downloadReadingEdition(book)}>DOWNLOAD HTML</button>
                  <button type="button" className="library-export-button" onClick={() => downloadBookBackup(book)}>BACKUP JSON</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="library-empty-state">
            <span aria-hidden="true">📖</span>
            <h3>Your bookshelf is ready.</h3>
            <p>When you finish a first manuscript in BLINKITA Studio, choose “Publish Reading Edition”. Your book will appear here on this device.</p>
            <button type="button" className="library-studio-link" onClick={() => navigate("/world/studio")}>START YOUR FIRST BOOK →</button>
          </div>
        )}
        <p className="library-storage-note">Your current Library collection is saved in this browser on this device. It is not yet synchronised to an online account. Download each HTML edition to keep an independent copy and move it between devices.</p>
      </section>

      <ExpandableSection
        className="library-paths-disclosure"
        eyebrow="YOUR LIVING KNOWLEDGE"
        title="Explore the knowledge spaces"
        description="Move directly into the learning and creation spaces connected to the Library."
        defaultOpen
      >
        <section className="library-paths" aria-label="BLINKITA Library pathways">
          {libraryPaths.map(path => (
            <article key={path.id} className="library-path-card">
              <span className="library-path-icon" aria-hidden="true">{path.icon}</span>
              <span className="library-path-title">{path.title}</span>
              <span className="library-path-description">{path.description}</span>
              <button type="button" className="library-path-action" onClick={() => navigate(path.route)}>{path.action} ↗</button>
            </article>
          ))}
        </section>
      </ExpandableSection>

      <ExpandableSection
        className="library-principle-disclosure"
        eyebrow="THE BLINKITA LIBRARY PRINCIPLE"
        title="Knowledge is something we keep alive."
        description="The library is a living field, not a static storehouse."
      >
        <p className="library-principle-copy">Knowledge is not something we simply store. We keep it alive by revisiting it, connecting it and allowing it to evolve.</p>
      </ExpandableSection>
    </main>
  );
}
