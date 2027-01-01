import { createEvent } from "../events/EventFactory.js";
import { emit } from "../events/EventBus.js";
import { EventTypes } from "../events/EventTypes.js";

const STORAGE_KEY = "blinkita_studio_projects_v1";

function readProjects() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Studio projects could not be loaded:", error);
    return [];
  }
}

function writeProjects(projects) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch (error) {
    console.warn("Studio projects could not be saved:", error);
    return false;
  }
}

function emitProjectActivity(type, project) {
  // Only non-sensitive project metadata enters Living Memory.
  // Manuscript text, briefs and workspace contents remain in Studio storage.
  const event = createEvent({
    type,
    source: "StudioProjects",
    payload: {
      projectId: project.id,
      title: project.title,
      projectType: project.creationType || project.type || "other",
      stage: project.stage || "idea",
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      sourceArchiveAssetId: project.sourceArchive?.assetId || null
    }
  });

  emit(type, event);
}

export const STUDIO_STAGES = [
  { id: "idea", label: "IDEA", description: "Clarify the idea and its purpose." },
  { id: "structure", label: "STRUCTURE", description: "Shape the plan and the essential parts." },
  { id: "create", label: "CREATE", description: "Develop the content and working materials." },
  { id: "refine", label: "REFINE", description: "Review, improve and prepare the result." },
  { id: "publish", label: "PUBLISH", description: "Prepare the creation for release." },
  { id: "grow", label: "GROW", description: "Share it, learn from its response and keep evolving." }
];

export const STUDIO_CREATION_TYPES = [
  { id: "book", label: "A book or ebook", description: "Books, guides, workbooks and manuscripts.", icon: "📖" },
  { id: "app", label: "A website or app", description: "Websites, platforms and digital products.", icon: "✧" },
  { id: "brand", label: "A brand or business", description: "Brand identity, offers and business projects.", icon: "◈" },
  { id: "media", label: "Video or media", description: "Videos, podcasts, scripts and campaigns.", icon: "▶" },
  { id: "design", label: "A visual creation", description: "Images, presentations and creative design.", icon: "✿" },
  { id: "other", label: "Something else", description: "A creation that does not fit a category yet.", icon: "＋" }
];

function createBookWorkspace(creationPlan = null) {
  const proposedChapters = Array.isArray(creationPlan?.outline)
    ? creationPlan.outline.map((title, index) => ({
        id: "chapter-" + (index + 1),
        title: String(title || "Chapter " + (index + 1)).slice(0, 240),
        purpose: "",
        draft: ""
      }))
    : [];
  return {
    subtitle: "",
    author: "",
    language: "en",
    copyright: "",
    coverImage: null,
    backCoverText: "",
    backCoverImage: null,
    audience: creationPlan?.audience || "",
    promise: creationPlan?.promise || "",
    voice: "",
    chapters: proposedChapters.length ? proposedChapters : [
      { id: "chapter-introduction", title: "Introduction", purpose: "Welcome the reader and explain why this book matters.", draft: "" },
      { id: "chapter-one", title: "Chapter 1", purpose: "", draft: "" },
      { id: "chapter-conclusion", title: "Conclusion", purpose: "Bring the central ideas together and leave the reader with a meaningful next step.", draft: "" }
    ]
  };
}

export const StudioProjects = {
  list() {
    return readProjects().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  create({ title, type, brief, sourceArchiveAsset = null, creationType = null, creationLabel = null, creationPlan = null }) {
    const now = new Date().toISOString();
    const project = {
      id: globalThis.crypto?.randomUUID?.() || `studio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: String(title || "Untitled creation").trim(),
      type: type || creationType || "other",
      creationType,
      creationLabel,
      creationPlan,
      brief: String(brief || "").trim(),
      sourceArchive: sourceArchiveAsset ? {
        assetId: sourceArchiveAsset.id,
        name: sourceArchiveAsset.name,
        category: sourceArchiveAsset.category,
        mimeType: sourceArchiveAsset.type || "",
        importedAt: sourceArchiveAsset.createdAt || now
      } : null,
      stage: "idea",
      createdAt: now,
      updatedAt: now,
      ...(type === "book" ? { book: createBookWorkspace(creationPlan) } : { workspace: { purpose: creationPlan?.concept || "", audience: creationPlan?.audience || "", outcome: creationPlan?.promise || "", requirements: Array.isArray(creationPlan?.outline) ? creationPlan.outline.join("\n") : "", notes: [creationPlan?.readerNeed, creationPlan?.firstStep].filter(Boolean).join("\n\n") } }),
      history: [{ id: `event-${Date.now()}`, type: "project_created", title: "Project created", createdAt: now }]
    };
    if (!writeProjects([project, ...readProjects()])) return null;
    emitProjectActivity(EventTypes.STUDIO_PROJECT_CREATED, project);
    return project;
  },

  update(id, updates) {
    const currentProjects = readProjects();
    const existing = currentProjects.find(project => project.id === id);
    if (!existing) return null;

    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    const projects = currentProjects.map(project => project.id === id ? updated : project);
    if (!writeProjects(projects)) return null;

    emitProjectActivity(EventTypes.STUDIO_PROJECT_UPDATED, updated);
    return updated;
  },

  remove(id) {
    const currentProjects = readProjects();
    const existing = currentProjects.find(project => project.id === id);
    const projects = currentProjects.filter(project => project.id !== id);
    if (!writeProjects(projects)) return false;

    if (existing) {
      emitProjectActivity(EventTypes.STUDIO_PROJECT_REMOVED, existing);
    }
    return true;
  }
};
