const STORAGE_KEY = "blinkita_market_listings_v1";

function readListings() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Market listings could not be loaded:", error);
    return [];
  }
}

function writeListings(listings) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
    return true;
  } catch (error) {
    console.warn("Market listings could not be saved:", error);
    return false;
  }
}

export const MARKET_CATEGORIES = [
  { id: "books", label: "Books & publications" },
  { id: "courses", label: "Courses & learning" },
  { id: "services", label: "Services & sessions" },
  { id: "experiences", label: "Experiences & retreats" },
  { id: "digital", label: "Digital creations" },
  { id: "worlds", label: "Living Worlds" },
  { id: "other", label: "Other creations" }
];

export const MarketStore = {
  list() {
    return readListings().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },
  create(input) {
    const now = new Date().toISOString();
    const listing = {
      id: globalThis.crypto?.randomUUID?.() || `listing-${Date.now()}`,
      title: String(input.title || "").trim(),
      category: input.category || "other",
      description: String(input.description || "").trim(),
      creator: String(input.creator || "").trim(),
      price: input.price === "" || input.price == null ? null : Number(input.price),
      currency: input.currency || "USD",
      status: "draft",
      visibility: "private",
      createdAt: now,
      updatedAt: now
    };
    if (!listing.title || !listing.description || !writeListings([listing, ...readListings()])) return null;
    return listing;
  },
  update(id, updates) {
    const listings = readListings().map(item => item.id === id
      ? { ...item, ...updates, updatedAt: new Date().toISOString() }
      : item);
    if (!writeListings(listings)) return null;
    return listings.find(item => item.id === id) || null;
  },
  remove(id) {
    return writeListings(readListings().filter(item => item.id !== id));
  }
};
