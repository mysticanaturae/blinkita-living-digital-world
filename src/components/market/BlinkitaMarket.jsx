import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BlinkitaMarket.css";
import ExpandableSection from "../shared/ExpandableSection";
import { MARKET_CATEGORIES, MarketStore } from "../../core/market/MarketStore";

const marketSpaces = [
  {
    id: "marketplace",
    icon: "✦",
    title: "MARKETPLACE",
    description: "Products, books, courses, services, experiences and digital creations.",
    detail: "Prepare and organize your own offerings, then discover what other creators bring into the world.",
    status: "AVAILABLE",
    action: "PREPARE AN OFFERING",
    target: "market-workspace"
  },
  {
    id: "circles",
    icon: "♡",
    title: "CIRCLES & COMMUNITY",
    description: "Share, discover and recommend offerings within trusted groups and communities.",
    detail: "The community space is available. Direct sharing of Market listings into Circles will follow when shared publishing and member permissions are connected.",
    status: "COMMUNITY SPACE AVAILABLE",
    action: "VISIT COMMUNITY",
    route: "/world/community"
  },
  {
    id: "light-network",
    icon: "◎",
    title: "LIGHT NETWORK",
    description: "An interactive world map illuminated by participating members and local creative hubs.",
    detail: "The planned network will let members choose whether to appear on the map. Selecting a light will open a local hub with participating creators and up to three featured offerings per member.",
    status: "IN DEVELOPMENT"
  },
  {
    id: "ambassadors",
    icon: "✧",
    title: "BLINKITA AMBASSADORS",
    description: "Community builders and connectors who help the network grow through meaningful relationships.",
    detail: "The ambassador space is planned to support member invitations, local connections, referrals and transparent recognition of contributions.",
    status: "IN DEVELOPMENT"
  },
  {
    id: "connected-worlds",
    icon: "◌",
    title: "CONNECTED WORLDS",
    description: "Discover connected BLINKITA projects, knowledge worlds and creative experiences.",
    detail: "The long-term Multiverse connection can bring together Planetarium, Tzolk'in, BLINKITA 13 Zodiac and other projects while allowing each world to keep its own identity.",
    status: "FOUNDATION AVAILABLE",
    action: "EXPLORE LIVING WORLDS",
    route: "/world/living-worlds"
  },
  {
    id: "local-hubs",
    icon: "⌖",
    title: "LOCAL HUBS",
    description: "Find creators, members and featured offerings by place and region.",
    detail: "Local hubs will be connected to the Light Network and will only display location and profile details that members have chosen to share.",
    status: "IN DEVELOPMENT"
  },
  {
    id: "partnerships",
    icon: "◇",
    title: "PARTNERSHIPS & OPPORTUNITIES",
    description: "Discover collaborations, referrals and opportunities for meaningful exchange.",
    detail: "A future space for creator partnerships, project collaborations and clearly defined referral relationships.",
    status: "IN DEVELOPMENT"
  }
];

const emptyForm = { title: "", category: "books", description: "", creator: "", price: "", currency: "USD" };

export default function BlinkitaMarket() {
  const navigate = useNavigate();
  const [listings, setListings] = useState(() => MarketStore.list());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const filtered = useMemo(() => listings.filter(item => {
    const matchesText = [item.title, item.description, item.creator].join(" ").toLowerCase().includes(search.toLowerCase());
    return matchesText && (category === "all" || item.category === category);
  }), [listings, search, category]);

  function openWorkspace() {
    document.getElementById("market-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function saveDraft(event) {
    event.preventDefault();
    const listing = editingId ? MarketStore.update(editingId, form) : MarketStore.create(form);
    if (!listing) {
      setMessage("Please add a title and description. Your browser must allow local storage.");
      return;
    }
    setListings(MarketStore.list());
    setForm(emptyForm);
    setEditingId(null);
    setMessage(editingId ? "Private draft updated on this device." : "Private draft saved on this device.");
  }

  function editDraft(item) {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      category: item.category || "other",
      description: item.description || "",
      creator: item.creator || "",
      price: item.price == null ? "" : String(item.price),
      currency: item.currency || "USD"
    });
    setMessage("Editing selected private draft.");
    document.getElementById("market-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  }

  function removeDraft(id) {
    if (MarketStore.remove(id)) setListings(MarketStore.list());
  }

  return (
    <main className="blinkita-market">
      <section className="market-header">
        <div className="market-kicker">BLINKITA MARKET™</div>
        <h1>DISCOVER · CONNECT · SHARE · EXCHANGE</h1>
        <p>A living marketplace connecting creations, creators, communities, places and worlds.</p>
      </section>

      <section className="market-status-panel" aria-label="Market capabilities">
        <span className="market-status-label">ONE CONNECTED MARKET</span>
        <h2>Bring your creation into a wider world.</h2>
        <p>BLINKITA Market brings together creator offerings, community connections, local discovery and connected projects. Private listing drafts currently stay on this device. Public publishing, shared member listings, checkout, payments, orders and delivery workflows require the future shared backend and integrations. No transaction is processed here.</p>
      </section>

      <section className="market-spaces-section" aria-labelledby="market-spaces-title">
        <div className="market-section-heading">
          <span>EXPLORE THE MARKET</span>
          <h2 id="market-spaces-title">One place. Many ways to connect.</h2>
          <p>Every space belongs to BLINKITA Market. Together they form a living network of creators, offerings and connected worlds.</p>
        </div>
        <div className="market-spaces-grid">
          {marketSpaces.map(space => (
            <article className="market-space-card" key={space.id}>
              <div className="market-space-card-top">
                <span className="market-space-icon" aria-hidden="true">{space.icon}</span>
                <span className={space.status === "AVAILABLE" || space.status === "COMMUNITY SPACE AVAILABLE" || space.status === "FOUNDATION AVAILABLE" ? "market-space-status is-available" : "market-space-status"}>{space.status}</span>
              </div>
              <h3>{space.title}</h3>
              <p className="market-space-description">{space.description}</p>
              <p className="market-space-detail">{space.detail}</p>
              {space.action && (
                <button
                  type="button"
                  className="market-path-action"
                  onClick={space.target ? openWorkspace : () => navigate(space.route)}
                >
                  {space.action} ↗
                </button>
              )}
            </article>
          ))}
        </div>
        <p className="market-multiverse-note"><strong>BLINKITA MULTIVERSE</strong> is the wider living vision behind these connections, not a separate Market category or destination.</p>
      </section>

      <section className="market-workspace" id="market-workspace" aria-labelledby="market-workspace-title">
        <div className="market-section-heading">
          <span>MARKETPLACE · CREATOR TOOLS</span>
          <h2 id="market-workspace-title">Prepare an offering</h2>
          <p>Shape the essentials before your listing becomes public.</p>
        </div>
        <form className="market-listing-form" onSubmit={saveDraft}>
          <label>Offering title<input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required maxLength={120} placeholder="What are you bringing into the world?" /></label>
          <label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{MARKET_CATEGORIES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
          <label className="market-form-wide">Description<textarea value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} required rows={5} maxLength={3000} placeholder="Describe what it is, who it serves and what the person receives." /></label>
          <label>Creator / provider<input value={form.creator} onChange={event => setForm({ ...form, creator: event.target.value })} maxLength={100} placeholder="Name or creator identity" /></label>
          <div className="market-price-fields">
            <label>Indicative price<input type="number" min="0" step="0.01" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} placeholder="Optional" /></label>
            <label>Currency<select value={form.currency} onChange={event => setForm({ ...form, currency: event.target.value })}><option value="USD">USD</option><option value="EUR">EUR</option><option value="BZD">BZD</option></select></label>
          </div>
          <div className="market-form-footer">
            <p>Saved as a private draft. It is not visible to other members.</p>
            <div className="market-form-actions">
              {editingId && <button type="button" className="market-cancel-edit" onClick={cancelEdit}>CANCEL EDIT</button>}
              <button type="submit">{editingId ? "UPDATE PRIVATE DRAFT" : "SAVE PRIVATE DRAFT"}</button>
            </div>
          </div>
          {message && <p className="market-form-message" role="status">{message}</p>}
        </form>
      </section>

      <section className="market-listings-section" aria-labelledby="market-listings-title">
        <div className="market-section-heading">
          <span>YOUR LOCAL LISTINGS</span>
          <h2 id="market-listings-title">Offering drafts</h2>
          <p>These drafts are stored in this browser only.</p>
        </div>
        <div className="market-filters">
          <input aria-label="Search your drafts" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search your drafts" />
          <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {MARKET_CATEGORIES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        {filtered.length ? (
          <div className="market-listings">
            {filtered.map(item => (
              <article className="market-listing-card" key={item.id}>
                <div className="market-listing-card-top">
                  <span>{MARKET_CATEGORIES.find(entry => entry.id === item.category)?.label || "Other"}</span>
                  <span className="market-draft-status">PRIVATE DRAFT</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className="market-listing-meta">
                  {item.creator && <span>{item.creator}</span>}
                  {item.price != null && <strong>{item.currency} {Number(item.price).toFixed(2)}</strong>}
                </div>
                <div className="market-card-actions">
                  <button type="button" className="market-edit-draft" onClick={() => editDraft(item)}>EDIT DRAFT</button>
                  <button type="button" className="market-delete-draft" onClick={() => removeDraft(item.id)}>DELETE DRAFT</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="market-empty">
            <strong>No matching offering drafts yet.</strong>
            <p>Create a private draft above. It will remain on this device until shared publishing is connected.</p>
          </div>
        )}
      </section>

      <ExpandableSection className="market-principle-disclosure" eyebrow="THE BLINKITA MARKET PRINCIPLE" title="Value finds connection." description="A market is more than a place where things are exchanged.">
        <p className="market-principle-copy">It is a living place where creators, offerings, people and places meet through meaningful contribution and exchange. Discovery, trust and transactions must work together, so each layer is being built with clear boundaries.</p>
      </ExpandableSection>
    </main>
  );
}
