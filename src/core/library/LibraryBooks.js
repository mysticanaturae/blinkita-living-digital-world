const STORAGE_KEY = "blinkita_library_books_v1";

function readBooks() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Library books could not be loaded:", error);
    return [];
  }
}

function writeBooks(books) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(books));
    return true;
  } catch (error) {
    console.warn("Library books could not be saved:", error);
    return false;
  }
}

function slugify(value) {
  return String(value || "blinkita-book")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "blinkita-book";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const LibraryBooks = {
  list() {
    return readBooks().sort((a, b) =>
      new Date(b.updatedAt || b.publishedAt) - new Date(a.updatedAt || a.publishedAt)
    );
  },

  publish(project) {
    if (!project || project.type !== "book") {
      return { ok: false, reason: "not-a-book" };
    }

    const book = project.book || {};
    const chapters = Array.isArray(book.chapters)
      ? book.chapters.map((chapter, index) => ({
          id: chapter.id || `chapter-${index + 1}`,
          title: String(chapter.title || `Chapter ${index + 1}`).trim(),
          purpose: String(chapter.purpose || "").trim(),
          content: String(chapter.draft || "").trim()
        })).filter(chapter => chapter.title || chapter.content)
      : [];

    if (!chapters.some(chapter => chapter.content)) {
      return { ok: false, reason: "empty-manuscript" };
    }

    const existing = readBooks();
    const previous = existing.find(item => item.projectId === project.id);
    const now = new Date().toISOString();
    const published = {
      id: previous?.id || globalThis.crypto?.randomUUID?.() || `library-${Date.now()}`,
      projectId: project.id,
      title: String(project.title || "Untitled book").trim(),
      subtitle: String(book.subtitle || "").trim(),
      description: String(project.brief || "").trim(),
      audience: String(book.audience || "").trim(),
      promise: String(book.promise || "").trim(),
      voice: String(book.voice || "").trim(),
      chapters,
      publishedAt: previous?.publishedAt || now,
      updatedAt: now,
      status: "published",
      formatVersion: 1
    };

    const next = [published, ...existing.filter(item => item.projectId !== project.id)];
    if (!writeBooks(next)) return { ok: false, reason: "storage-unavailable" };
    return { ok: true, book: published, updated: Boolean(previous) };
  },

  remove(id) {
    return writeBooks(readBooks().filter(book => book.id !== id));
  },

  exportBackup(book) {
    if (!book) return null;
    return {
      filename: `${slugify(book.title)}-blinkita-library-backup.json`,
      content: JSON.stringify({
        format: "blinkita-library-book",
        version: 1,
        book
      }, null, 2)
    };
  },

  importBackup(payload) {
    const source = payload?.format === "blinkita-library-book" ? payload.book : payload;
    if (!source || typeof source !== "object" || !String(source.title || "").trim() || !Array.isArray(source.chapters)) {
      return { ok: false, reason: "invalid-backup" };
    }

    const now = new Date().toISOString();
    const imported = {
      id: String(source.id || globalThis.crypto?.randomUUID?.() || `library-${Date.now()}`),
      projectId: String(source.projectId || `imported-${source.id || Date.now()}`),
      title: String(source.title).trim().slice(0, 180),
      subtitle: String(source.subtitle || "").slice(0, 300),
      description: String(source.description || "").slice(0, 4000),
      audience: String(source.audience || "").slice(0, 500),
      promise: String(source.promise || "").slice(0, 2000),
      voice: String(source.voice || "").slice(0, 1000),
      chapters: source.chapters.map((chapter, index) => ({
        id: String(chapter?.id || `chapter-${index + 1}`),
        title: String(chapter?.title || `Chapter ${index + 1}`).slice(0, 300),
        purpose: String(chapter?.purpose || "").slice(0, 2000),
        content: String(chapter?.content ?? chapter?.draft ?? "")
      })).filter(chapter => chapter.title || chapter.content),
      publishedAt: source.publishedAt || now,
      updatedAt: now,
      status: "published",
      formatVersion: 1
    };

    if (!imported.chapters.some(chapter => chapter.content.trim())) {
      return { ok: false, reason: "empty-manuscript" };
    }

    const existing = readBooks();
    const previous = existing.find(item => item.projectId === imported.projectId || item.id === imported.id);
    if (previous) imported.id = previous.id;
    const next = [imported, ...existing.filter(item => item.id !== imported.id && item.projectId !== imported.projectId)];
    if (!writeBooks(next)) return { ok: false, reason: "storage-unavailable" };
    return { ok: true, book: imported, updated: Boolean(previous) };
  },

  exportHtml(book) {
    if (!book) return null;
    const title = escapeHtml(book.title);
    const subtitle = escapeHtml(book.subtitle);
    const description = escapeHtml(book.description);
    const chapters = (book.chapters || []).map((chapter, index) => `
      <section class="chapter">
        <p class="chapter-number">CHAPTER ${String(index + 1).padStart(2, "0")}</p>
        <h2>${escapeHtml(chapter.title)}</h2>
        ${chapter.purpose ? `<p class="chapter-purpose">${escapeHtml(chapter.purpose)}</p>` : ""}
        <div class="chapter-content">${escapeHtml(chapter.content)}</div>
      </section>
    `).join("");

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${description}">
<title>${title} · BLINKITA</title>
<style>
:root{color-scheme:light;--ink:#234b40;--muted:#71847a;--gold:#b58a48;--paper:#fbfaf4}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:#344c43;font:17px/1.85 Georgia,"Times New Roman",serif}
.book{width:min(820px,100% - 40px);margin:0 auto;padding:clamp(48px,9vw,104px) 0 90px}
.cover{min-height:62vh;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid #dedbcc;padding-bottom:54px;margin-bottom:64px}
.brand{font:700 11px/1.4 Arial,sans-serif;letter-spacing:.24em;color:var(--gold)}
h1{margin:26px 0 12px;color:var(--ink);font-size:clamp(42px,8vw,72px);font-weight:400;line-height:1.05}
.subtitle{max-width:620px;color:var(--muted);font-size:23px;font-style:italic}
.description{max-width:650px;margin-top:42px;color:#60756a;font-size:15px}
.chapter{padding:0 0 52px;margin:0 0 52px;border-bottom:1px solid #e5e1d5;break-inside:avoid}
.chapter-number{font:700 10px/1.5 Arial,sans-serif;letter-spacing:.2em;color:var(--gold)}
h2{margin:12px 0 24px;color:var(--ink);font-size:34px;font-weight:400;line-height:1.2}
.chapter-purpose{color:var(--muted);font-style:italic}
.chapter-content{white-space:pre-wrap;overflow-wrap:anywhere}
.footer{padding-top:28px;color:#8b958d;font:11px/1.6 Arial,sans-serif;letter-spacing:.08em;text-align:center}
@media print{body{background:#fff}.book{width:100%;padding:0}.cover{min-height:85vh;page-break-after:always}.chapter{break-inside:avoid-page}a{color:inherit}}
</style>
</head>
<body><main class="book">
<header class="cover"><span class="brand">BLINKITA · LIVING KNOWLEDGE</span><h1>${title}</h1>${subtitle ? `<p class="subtitle">${subtitle}</p>` : ""}${description ? `<p class="description">${description}</p>` : ""}</header>
${chapters}
<footer class="footer">CREATED WITH BLINKITA STUDIO · ${new Date(book.publishedAt || Date.now()).getFullYear()}</footer>
</main></body></html>`;

    return { filename: `${slugify(book.title)}-blinkita-ebook.html`, content: html };
  }
};
