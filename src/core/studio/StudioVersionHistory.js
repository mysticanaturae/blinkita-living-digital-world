const DB_NAME = "blinkita_studio_version_history";
const DB_VERSION = 1;
const STORE_NAME = "versions";
const MAX_VERSIONS_PER_PROJECT = 20;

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
        store.createIndex("projectId", "projectId");
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Version history could not be opened."));
  });
}

function runTransaction(mode, operation) {
  return openDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    let request;
    try {
      request = operation(store);
    } catch (error) {
      db.close();
      reject(error);
      return;
    }
    transaction.oncomplete = () => {
      const result = request?.result ?? true;
      db.close();
      resolve(result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || request?.error || new Error("Version history operation failed."));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("Version history operation was cancelled."));
    };
  }));
}

export function createProjectSnapshot(project = {}) {
  return JSON.parse(JSON.stringify({
    title: project.title || "",
    type: project.type || "other",
    brief: project.brief || "",
    stage: project.stage || "idea",
    sourceArchive: project.sourceArchive || null,
    book: project.book || null,
    workspace: project.workspace || null
  }));
}

export function estimateSnapshotBytes(snapshot) {
  return new TextEncoder().encode(JSON.stringify(snapshot)).length;
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `version-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function versionLabel(label) {
  const cleaned = String(label || "").trim().slice(0, 100);
  return cleaned || "Creative checkpoint";
}

export const StudioVersionHistory = {
  async list(projectId) {
    const records = await runTransaction("readonly", store => store.getAll());
    return (records || [])
      .filter(record => record.projectId === projectId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(({ snapshot, ...metadata }) => metadata);
  },

  async create(project, label = "Creative checkpoint") {
    if (!project?.id) throw new Error("A saved project is required to create a version.");
    const snapshot = createProjectSnapshot(project);
    const record = {
      id: createId(),
      projectId: project.id,
      label: versionLabel(label),
      createdAt: new Date().toISOString(),
      snapshot,
      snapshotBytes: estimateSnapshotBytes(snapshot)
    };
    await runTransaction("readwrite", store => store.put(record));
    const records = await runTransaction("readonly", store => store.getAll());
    const projectVersions = (records || [])
      .filter(item => item.projectId === project.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const expired = projectVersions.slice(MAX_VERSIONS_PER_PROJECT);
    if (expired.length) {
      await runTransaction("readwrite", store => {
        expired.forEach(item => store.delete(item.id));
        return null;
      });
    }
    const { snapshot: ignored, ...metadata } = record;
    return metadata;
  },

  async restore(project, versionId) {
    if (!project?.id) throw new Error("A saved project is required.");
    const record = await runTransaction("readonly", store => store.get(versionId));
    if (!record || record.projectId !== project.id) {
      throw new Error("That version does not belong to this project.");
    }
    await this.create(project, "Safety checkpoint · before restore");
    return {
      ...record.snapshot,
      id: project.id,
      createdAt: project.createdAt
    };
  }
};
