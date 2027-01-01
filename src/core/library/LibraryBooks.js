import { CreativeArchive } from "./CreativeArchive.js";
import { createEvent } from "../events/EventFactory.js";
import { emit } from "../events/EventBus.js";
import { EventTypes } from "../events/EventTypes.js";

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
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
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

function emitLibraryActivity(type, book) {
  if (!book) return;
  const payload = {
    bookId: book.id, projectId: book.projectId || null, title: book.title,
    author: book.author || "", language: book.language || "en",
    status: book.status || "published",
    publishedAt: book.publishedAt || null, updatedAt: book.updatedAt || null
  };
  emit(type, createEvent({ type, source: "LibraryBooks", payload }));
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
          content: String(chapter.draft || "").trim(),
          image: chapter.image || null,
          imageCaption: String(chapter.imageCaption || "").trim()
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
      author: String(book.author || "").trim(),
      language: String(book.language || "en").trim(),
      copyright: String(book.copyright || "").trim(),
      coverImage: book.coverImage || null,
      backCoverText: String(book.backCoverText || "").trim(),
      backCoverImage: book.backCoverImage || null,
      coverDesign: book.coverDesign || {},
      interiorDesign: book.interiorDesign || {},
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
    emitLibraryActivity(EventTypes.LIBRARY_BOOK_PUBLISHED, published);
    return { ok: true, book: published, updated: Boolean(previous) };
  },

  remove(id) {
    const existing = readBooks().find(book => book.id === id);
    const saved = writeBooks(readBooks().filter(book => book.id !== id));
    if (saved && existing) emitLibraryActivity(EventTypes.LIBRARY_BOOK_REMOVED, existing);
    return saved;
  },

  async exportBackup(book) {
    if (!book) return null;
    const references = [book.coverImage, book.backCoverImage, ...(book.chapters || []).map(chapter => chapter.image)].filter(Boolean);
    const embeddedImages = {};
    for (const reference of references) {
      const id = reference.assetId;
      if (!id || embeddedImages[id]) continue;
      const record = await CreativeArchive.get(id);
      if (!record?.blob) continue;
      embeddedImages[id] = {
        name: record.name,
        type: record.type,
        data: await new Promise(resolve => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve("");
          reader.readAsDataURL(record.blob);
        })
      };
    }
    return {
      filename: `${slugify(book.title)}-blinkita-library-backup.json`,
      content: JSON.stringify({ format: "blinkita-library-book", version: 2, book, embeddedImages }, null, 2)
    };
  },

  async importBackup(payload) {
    const source = payload?.format === "blinkita-library-book" ? payload.book : payload;
    if (!source || typeof source !== "object" || !String(source.title || "").trim() || !Array.isArray(source.chapters)) {
      return { ok: false, reason: "invalid-backup" };
    }

    const embeddedImages = payload?.embeddedImages || {};
    const restoredImages = {};
    let imagesMissing = 0;
    for (const [oldId, image] of Object.entries(embeddedImages)) {
      try {
        const match = String(image.data || "").match(/^data:([^;,]+);base64,(.+)$/);
        if (!match) throw new Error("Invalid embedded image");
        const binary = atob(match[2]);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
        const file = new File([bytes], image.name || "book-image", { type: match[1] || image.type || "image/jpeg" });
        const result = await CreativeArchive.addFiles([file], { tags: "restored book artwork" });
        if (result[0]?.ok) restoredImages[oldId] = { assetId: result[0].asset.id, name: result[0].asset.name, type: result[0].asset.type };
        else imagesMissing += 1;
      } catch {
        imagesMissing += 1;
      }
    }
    const remapImage = reference => {
      if (!reference?.assetId) return null;
      return restoredImages[reference.assetId] || (embeddedImages[reference.assetId] ? null : reference);
    };
    const now = new Date().toISOString();
    const imported = {
      id: String(source.id || globalThis.crypto?.randomUUID?.() || `library-${Date.now()}`),
      projectId: String(source.projectId || `imported-${source.id || Date.now()}`),
      title: String(source.title).trim().slice(0, 180),
      subtitle: String(source.subtitle || "").slice(0, 300),
      author: String(source.author || "").slice(0, 180),
      language: String(source.language || "en").slice(0, 20),
      copyright: String(source.copyright || "").slice(0, 500),
      coverImage: remapImage(source.coverImage),
      backCoverText: String(source.backCoverText || "").slice(0, 4000),
      backCoverImage: remapImage(source.backCoverImage),
      coverDesign: source.coverDesign || {},
      interiorDesign: source.interiorDesign || {},
      description: String(source.description || "").slice(0, 4000),
      audience: String(source.audience || "").slice(0, 500),
      promise: String(source.promise || "").slice(0, 2000),
      voice: String(source.voice || "").slice(0, 1000),
      chapters: source.chapters.map((chapter, index) => ({
        id: String(chapter?.id || `chapter-${index + 1}`),
        title: String(chapter?.title || `Chapter ${index + 1}`).slice(0, 300),
        purpose: String(chapter?.purpose || "").slice(0, 2000),
        content: String(chapter?.content ?? chapter?.draft ?? ""),
        image: remapImage(chapter?.image),
        imageCaption: String(chapter?.imageCaption || "").slice(0, 500)
      })).filter(chapter => chapter.title || chapter.content),
      publishedAt: source.publishedAt || now,
      updatedAt: now,
      status: "published",
      formatVersion: 2
    };

    if (!imported.chapters.some(chapter => chapter.content.trim())) {
      return { ok: false, reason: "empty-manuscript" };
    }
    const existing = readBooks();
    const previous = existing.find(item => item.projectId === imported.projectId || item.id === imported.id);
    if (previous) imported.id = previous.id;
    const next = [imported, ...existing.filter(item => item.id !== imported.id && item.projectId !== imported.projectId)];
    if (!writeBooks(next)) return { ok: false, reason: "storage-unavailable" };
    emitLibraryActivity(EventTypes.LIBRARY_BOOK_IMPORTED, imported);
    return { ok: true, book: imported, updated: Boolean(previous), imagesRestored: Object.keys(restoredImages).length, imagesMissing };
  },

  async exportHtml(book) {
    if (!book) return null;
    const imageIds = [book.coverImage?.assetId, book.backCoverImage?.assetId, ...(book.chapters || []).map(chapter => chapter.image?.assetId)].filter(Boolean);
    const imageData = {};
    for (const id of [...new Set(imageIds)]) {
      const record = await CreativeArchive.get(id);
      if (record?.blob) imageData[id] = await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(record.blob);
      });
    }
    const imageFor = reference => reference?.assetId ? imageData[reference.assetId] || "" : "";
    const title = escapeHtml(book.title);
    const subtitle = escapeHtml(book.subtitle);
    const description = escapeHtml(book.description);
    const author = escapeHtml(book.author);
    const copyright = escapeHtml(book.copyright);
    const coverImage = imageFor(book.coverImage);
    const backCoverImage = imageFor(book.backCoverImage);
    const coverDesign = book.coverDesign || {};
    const interiorDesign = book.interiorDesign || {};
    const allowed = (value, choices, fallback) => choices.includes(value) ? value : fallback;
    const coverTemplate = allowed(coverDesign.template, ["editorial", "minimal", "botanical", "celestial"], "editorial");
    const coverPalette = allowed(coverDesign.palette, ["emerald", "ocean", "earth", "midnight", "rose"], "emerald");
    const coverAlignment = allowed(coverDesign.alignment, ["center", "left"], "center");
    const readingFont = allowed(interiorDesign.font, ["classic", "modern", "literary"], "classic");
    const readingWidth = allowed(interiorDesign.width, ["comfortable", "narrow", "wide"], "comfortable");
    const language = escapeHtml(book.language || "en");
    const chapterList = book.chapters || [];
    const tableOfContents = chapterList.map((chapter, index) =>
      `<li><a href="#chapter-${index + 1}">${escapeHtml(chapter.title)}</a></li>`
    ).join("");
    const chapters = chapterList.map((chapter, index) => `
      <section class="chapter" id="chapter-${index + 1}">
        <p class="chapter-number">CHAPTER ${String(index + 1).padStart(2, "0")}</p>
        <h2>${escapeHtml(chapter.title)}</h2>
        ${chapter.purpose ? `<p class="chapter-purpose">${escapeHtml(chapter.purpose)}</p>` : ""}
        ${imageFor(chapter.image) ? `<figure class="chapter-image"><img src="${imageFor(chapter.image)}" alt="${escapeHtml(chapter.imageCaption || chapter.title)}">${chapter.imageCaption ? `<figcaption>${escapeHtml(chapter.imageCaption)}</figcaption>` : ""}</figure>` : ""}
        <div class="chapter-content">${escapeHtml(chapter.content)}</div>
      </section>
    `).join("");

    const html = `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${description}">
<title>${title} · BLINKITA</title>
<style>
:root{color-scheme:light;--ink:#234b40;--muted:#71847a;--gold:#b58a48;--paper:#fbfaf4}
.palette-ocean{--ink:#145d70;--gold:#c6a66a;--paper:#f2f8f7}.palette-earth{--ink:#8a4d38;--gold:#bd8b58;--paper:#fbf2e9}.palette-midnight{--ink:#20294c;--gold:#d6b76d;--paper:#f4f3f8}.palette-rose{--ink:#74495d;--gold:#b98a91;--paper:#fbf3f5}
.font-modern{font-family:Arial,sans-serif}.font-literary{font-family:"Palatino Linotype",Palatino,Georgia,serif}
.book.width-narrow{width:min(680px,100% - 40px)}.book.width-wide{width:min(960px,100% - 40px)}
.cover-editorial{border-bottom:2px solid var(--gold)}.cover-minimal{min-height:52vh;border:0;padding:9vh 7%;background:color-mix(in srgb,var(--ink) 5%,var(--paper))}.cover-botanical{padding:34px;border:1px solid var(--gold);border-radius:22px;background:color-mix(in srgb,var(--ink) 7%,var(--paper))}.cover-celestial{min-height:72vh;padding:8%;border-radius:8px;background:linear-gradient(145deg,color-mix(in srgb,var(--ink) 88%,#101827),var(--ink));color:#fff}
.cover-celestial h1,.cover-celestial .subtitle,.cover-celestial .author,.cover-celestial .description{color:#fff}.cover-celestial .brand{color:#e4c783}
.cover.align-left{align-items:flex-start;text-align:left}.cover.align-center{align-items:center;text-align:center}.cover.align-center .subtitle,.cover.align-center .description{margin-left:auto;margin-right:auto}
.cover-minimal .cover-image,.cover-botanical .cover-image,.cover-celestial .cover-image{max-height:34vh;width:100%;object-fit:cover;border-radius:5px}
.back-cover.palette-ocean{border-color:#145d70}.back-cover.palette-earth{border-color:#8a4d38}.back-cover.palette-midnight{border-color:#20294c}.back-cover.palette-rose{border-color:#74495d}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:#344c43;font:17px/1.85 Georgia,"Times New Roman",serif}
.book{width:min(820px,100% - 40px);margin:0 auto;padding:clamp(48px,9vw,104px) 0 90px}
.cover{min-height:62vh;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid #dedbcc;padding-bottom:54px;margin-bottom:64px}
.brand{font:700 11px/1.4 Arial,sans-serif;letter-spacing:.24em;color:var(--gold)}
h1{margin:26px 0 12px;color:var(--ink);font-size:clamp(42px,8vw,72px);font-weight:400;line-height:1.05}
.subtitle{max-width:620px;color:var(--muted);font-size:23px;font-style:italic}
.description{max-width:650px;margin-top:42px;color:#60756a;font-size:15px}\n.author{margin-top:32px;color:var(--ink);font:700 12px/1.5 Arial,sans-serif;letter-spacing:.12em}\n.toc{margin:0 0 62px;padding:26px 30px;border:1px solid #e5e1d5;border-radius:12px}\n.toc h2{margin:0 0 15px;font-size:24px}\n.toc ol{margin:0;padding-left:22px}\n.toc a{color:var(--ink);text-decoration:none}\n.copyright{margin-top:20px;color:var(--muted);font:12px/1.6 Arial,sans-serif}
.chapter{padding:0 0 52px;margin:0 0 52px;border-bottom:1px solid #e5e1d5;break-inside:avoid}
.chapter-number{font:700 10px/1.5 Arial,sans-serif;letter-spacing:.2em;color:var(--gold)}
h2{margin:12px 0 24px;color:var(--ink);font-size:34px;font-weight:400;line-height:1.2}
.chapter-purpose{color:var(--muted);font-style:italic}
.chapter-content{white-space:pre-wrap;overflow-wrap:anywhere}.cover-image{display:block;max-width:100%;max-height:420px;object-fit:contain;margin:28px auto}.chapter-image{margin:28px 0;text-align:center}.chapter-image img{max-width:100%;max-height:620px;object-fit:contain}.chapter-image figcaption{margin-top:8px;color:var(--muted);font:12px/1.5 Arial,sans-serif}.back-cover{min-height:60vh;display:flex;flex-direction:column;justify-content:center;border-top:1px solid #dedbcc;margin-top:70px;padding-top:48px;break-before:page}.back-cover img{max-width:100%;max-height:360px;object-fit:contain;margin:0 auto 28px}.back-cover p{white-space:pre-wrap}
.footer{padding-top:28px;color:#8b958d;font:11px/1.6 Arial,sans-serif;letter-spacing:.08em;text-align:center}
@media print{body{background:#fff}.book{width:100%;padding:0}.cover{min-height:85vh;page-break-after:always}.chapter{break-inside:avoid-page}a{color:inherit}}
</style>
</head>
<body><main class="book palette-${coverPalette} font-${readingFont} width-${readingWidth}">
<header class="cover cover-${coverTemplate} align-${coverAlignment}"><span class="brand">BLINKITA · LIVING KNOWLEDGE</span>${coverImage ? `<img class="cover-image" src="${coverImage}" alt="Book cover artwork">` : ""}<h1>${title}</h1>${subtitle ? `<p class="subtitle">${subtitle}</p>` : ""}${author ? `<p class="author">${author}</p>` : ""}${description ? `<p class="description">${description}</p>` : ""}${copyright ? `<p class="copyright">${copyright}</p>` : ""}</header>
<nav class="toc" aria-label="Table of contents"><h2>Contents</h2><ol>${tableOfContents}</ol></nav>
${chapters}
<section class="back-cover palette-${coverPalette}">${backCoverImage ? `<img src="${backCoverImage}" alt="Back cover artwork">` : ""}<p>${escapeHtml(book.backCoverText || "")}</p></section>
<footer class="footer">CREATED WITH BLINKITA STUDIO · ${new Date(book.publishedAt || Date.now()).getFullYear()}</footer>
</main></body></html>`;

    return { filename: `${slugify(book.title)}-blinkita-ebook.html`, content: html };
  }
};
