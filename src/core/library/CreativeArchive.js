import { createEvent } from "../events/EventFactory.js";
import { emit } from "../events/EventBus.js";
import { EventTypes } from "../events/EventTypes.js";

const DB_NAME = "blinkita_creative_archive";
const DB_VERSION = 1;
const STORE_NAME = "assets";
const MAX_FILE_SIZE = 250 * 1024 * 1024;

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
        store.createIndex("category", "category");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("The archive database could not be opened."));
  });
}

function transactionRequest(mode, operation) {
  return openDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    let request;
    try { request = operation(store); }
    catch (error) { db.close(); reject(error); return; }
    transaction.oncomplete = () => { db.close(); resolve(request?.result ?? true); };
    transaction.onerror = () => { db.close(); reject(transaction.error || request?.error || new Error("Archive operation failed.")); };
    transaction.onabort = () => { db.close(); reject(transaction.error || new Error("Archive operation was cancelled.")); };
  }));
}

function inferCategory(file) {
  const type = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (type === "application/pdf" || name.endsWith(".pdf")) return "document";
  if (type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac|aiff?)$/.test(name)) return "audio";
  if (type.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v)$/.test(name)) return "video";
  if (type.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|tiff?)$/.test(name)) return "image";
  if (/\.(docx?|odt|rtf|txt|md|pages)$/.test(name)) return "document";
  if (/\.(pptx?|key)$/.test(name)) return "presentation";
  if (/\.(xlsx?|csv|ods)$/.test(name)) return "spreadsheet";
  if (/\.(zip|rar|7z|tar|gz)$/.test(name)) return "archive";
  return "other";
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `archive-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function emitArchiveActivity(type, record) {
  if (!record) return;
  const payload = {
    assetId: record.id, name: record.name, category: record.category,
    mimeType: record.type || "", size: Number(record.size || 0),
    source: record.source || "imported",
    createdAt: record.createdAt || null, updatedAt: record.updatedAt || null
  };
  emit(type, createEvent({ type, source: "CreativeArchive", payload }));
}

export const CreativeArchive = {
  maxFileSize: MAX_FILE_SIZE,
  async list() {
    const records = await transactionRequest("readonly", store => store.getAll());
    return (records || []).map(({ blob, ...metadata }) => metadata)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },
  async addFiles(files, details = {}) {
    const results = [];
    for (const file of Array.from(files || [])) {
      if (file.size > MAX_FILE_SIZE) {
        results.push({ ok: false, name: file.name, reason: "file-too-large" });
        continue;
      }
      const record = {
        id: createId(),
        name: String(file.name || "Untitled file").slice(0, 240),
        type: String(file.type || "application/octet-stream").slice(0, 160),
        size: file.size,
        category: inferCategory(file),
        description: String(details.description || "").slice(0, 2000),
        tags: String(details.tags || "").split(",").map(tag => tag.trim()).filter(Boolean).slice(0, 20),
        source: "imported",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        blob: file
      };
      try {
        await transactionRequest("readwrite", store => store.put(record));
        const { blob, ...metadata } = record;
        results.push({ ok: true, asset: metadata });
        emitArchiveActivity(EventTypes.ARCHIVE_ASSET_ADDED, metadata);
      } catch (error) {
        results.push({ ok: false, name: file.name, reason: "storage-failed", message: error.message });
      }
    }
    return results;
  },
  async get(id) {
    return transactionRequest("readonly", store => store.get(id));
  },
  async update(id, patch) {
    const current = await this.get(id);
    if (!current) return false;
    const updated = {
      ...current,
      description: patch.description === undefined ? current.description : String(patch.description).slice(0, 2000),
      tags: patch.tags === undefined ? current.tags : String(patch.tags).split(",").map(tag => tag.trim()).filter(Boolean).slice(0, 20),
      bookIntelligence: patch.bookIntelligence === undefined ? current.bookIntelligence : patch.bookIntelligence,
      marketDraft: patch.marketDraft === undefined ? current.marketDraft : patch.marketDraft,
      offerDraft: patch.offerDraft === undefined ? current.offerDraft : patch.offerDraft,
      updatedAt: new Date().toISOString()
    };
    const saved = await transactionRequest("readwrite", store => store.put(updated));
    const isOfferDraftUpdate = patch.offerDraft !== undefined;
    const isMarketDraftUpdate = patch.marketDraft !== undefined;
    if (!isOfferDraftUpdate && !isMarketDraftUpdate) {
      emitArchiveActivity(EventTypes.ARCHIVE_ASSET_UPDATED, updated);
    }
    return saved;
  },
  async remove(id) {
    const existing = await this.get(id);
    const removed = await transactionRequest("readwrite", store => store.delete(id));
    if (existing) emitArchiveActivity(EventTypes.ARCHIVE_ASSET_REMOVED, existing);
    return removed;
  }
};
