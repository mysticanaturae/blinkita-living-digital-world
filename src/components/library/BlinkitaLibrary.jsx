import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BlinkitaLibrary.css";
import ExpandableSection from "../shared/ExpandableSection";
import { LibraryBooks } from "../../core/library/LibraryBooks";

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

function downloadBookBackup(book) {
  const backup = LibraryBooks.exportBackup(book);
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

function downloadReadingEdition(book) {
  const edition = LibraryBooks.exportHtml(book);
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
  const [books, setBooks] = useState([]);
  const [activeBookId, setActiveBookId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setBooks(LibraryBooks.list());
  }, []);

  const activeBook = books.find(book => book.id === activeBookId) || null;

  function refreshBooks() {
    setBooks(LibraryBooks.list());
  }

  async function importBookBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      const result = LibraryBooks.importBackup(payload);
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
        setNotice(result.updated ? "The existing Library edition has been updated from your backup." : "Your book backup has been restored to this Library.");
      }
    } catch {
      setNotice("The selected file could not be read as a valid book backup.");
    } finally {
      event.target.value = "";
    }
  }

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
                  <div className="library-reader-text">{chapter.content}</div>
                </section>
              ))}
            </div>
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
