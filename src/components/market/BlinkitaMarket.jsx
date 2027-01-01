import React from "react";
import { CreativeArchive } from "../../core/library/CreativeArchive";
import { createEvent } from "../../core/events/EventFactory.js";
import { emit } from "../../core/events/EventBus.js";
import { EventTypes } from "../../core/events/EventTypes.js";
import { useNavigate } from "react-router-dom";
import "./BlinkitaMarket.css";
import ExpandableSection from "../shared/ExpandableSection";
import OfferCreator from "./OfferCreator";

const marketPaths = [
  {
    id: "buy",
    icon: "✦",
    title: "I WANT TO EXPLORE CREATIONS",
    description: "Visit the Library to discover available reading editions and knowledge.",
    action: "EXPLORE THE LIBRARY",
    route: "/world/library",
    status: "LIBRARY"
  },
  {
    id: "sell",
    icon: "◈",
    title: "I WANT TO SHARE MY CREATION",
    description: "Develop a book, digital product, creative project or offering in Studio.",
    action: "OPEN STUDIO",
    route: "/world/studio",
    status: "CREATOR TOOLS"
  },
  {
    id: "offer",
    icon: "✧",
    title: "I WANT TO OFFER MY KNOWLEDGE",
    description: "Shape a learning resource, service concept or experience before presenting it.",
    action: "PREPARE AN OFFER",
    route: "/world/studio",
    status: "PREPARATION"
  },
  {
    id: "discover",
    icon: "◌",
    title: "I WANT TO DISCOVER LIVING WORLDS",
    description: "Explore the projects and connected worlds taking shape across the ecosystem.",
    action: "EXPLORE LIVING WORLDS",
    route: "/world/living-worlds",
    status: "DISCOVERY"
  },
  {
    id: "support",
    icon: "♡",
    title: "I WANT TO CONNECT & SUPPORT",
    description: "Meet the community and discover ways to participate and contribute.",
    action: "VISIT COMMUNITY",
    route: "/world/community",
    status: "COMMUNITY"
  },
  {
    id: "value",
    icon: "∞",
    title: "I WANT TO DEVELOP AN IDEA",
    description: "Learn how to shape an idea into something meaningful and ready to share.",
    action: "OPEN THE ACADEMY",
    route: "/world/academy",
    status: "LEARNING"
  }
];

export default function BlinkitaMarket() {
  const navigate = useNavigate();
  const [archiveItems, setArchiveItems] = React.useState([]);
  const [drafts, setDrafts] = React.useState({});
  const [expandedId, setExpandedId] = React.useState(null);
  const [notice, setNotice] = React.useState("");
  const [savingId, setSavingId] = React.useState(null);

  React.useEffect(() => {
    let active = true;
    CreativeArchive.list()
      .then(items => {
        if (!active) return;
        const analysed = items.filter(item => item.bookIntelligence?.profile);
        setArchiveItems(analysed);
        setDrafts(Object.fromEntries(analysed.filter(item => item.marketDraft).map(item => [item.id, item.marketDraft])));
      })
      .catch(error => { if (active) setNotice(error.message || "Your Creative Archive could not be opened."); });
    return () => { active = false; };
  }, []);

  function prepareListing(asset) {
    const intelligence = asset.bookIntelligence;
    const fields = intelligence.fields || {};
    const draft = asset.marketDraft || {
      title: intelligence.profile?.title || asset.name.replace(/\.[^.]+$/, ""),
      subtitle: fields.subtitle || "",
      description: fields.description || intelligence.profile?.summary || "",
      audience: fields.audience || (intelligence.profile?.readerProblems || []).join("\\n"),
      promise: fields.promise || "",
      format: "Digital book (PDF)",
      price: "",
      currency: "USD",
      status: "draft",
      sourceAssetId: asset.id,
      sourceFileName: asset.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setDrafts(current => ({ ...current, [asset.id]: draft }));
    setExpandedId(asset.id);
    setNotice("AI has prepared an editable listing draft from the book analysis. Review every detail before saving.");
  }

  function updateDraft(assetId, field, value) {
    setDrafts(current => ({
      ...current,
      [assetId]: { ...current[assetId], [field]: value, updatedAt: new Date().toISOString() }
    }));
  }

  async function saveDraft(asset) {
    const draft = drafts[asset.id];
    if (!draft) return;
    setSavingId(asset.id);
    setNotice("");
    try {
      const saved = await CreativeArchive.update(asset.id, { marketDraft: { ...draft, status: "draft", sourceAssetId: asset.id, sourceFileName: asset.name, updatedAt: new Date().toISOString() } });
      if (!saved) throw new Error("The original archive item could not be updated.");
      emit(EventTypes.MARKET_DRAFT_SAVED, createEvent({
        type: EventTypes.MARKET_DRAFT_SAVED,
        source: "BlinkitaMarket",
        payload: {
          sourceAssetId: asset.id,
          sourceFileName: asset.name,
          draftKind: "book_listing",
          status: "draft",
          savedAt: new Date().toISOString()
        }
      }));
      setNotice(`Draft saved for “${draft.title || asset.name}”. It is private and has not been published.`);
    } catch (error) {
      setNotice(error.message || "The listing draft could not be saved.");
    } finally {
      setSavingId(null);
    }
  }

  const analysedBooks = archiveItems.filter(item => item.bookIntelligence?.profile);

  return (
    <main className="blinkita-market">
      <section className="market-header">
        <div className="market-kicker">BLINKITA MARKET™</div>
        <h1>BRING YOUR CREATION INTO THE WORLD</h1>
        <p>Discover creations, knowledge, experiences and meaningful ways to exchange value across the BLINKITA ecosystem.</p>
      </section>

      <section className="market-status-panel" aria-label="Market availability">
        <span className="market-status-label">THE MARKET IS TAKING SHAPE</span>
        <h2>Explore what is available today. Prepare what comes next.</h2>
        <p>AI-prepared book listings can be drafted and saved privately. Public seller listings, checkout, payments and order management are still being developed. Nothing is published or sold from this page yet.</p>
      </section>

      <OfferCreator />

      <section className="market-ai-drafts" aria-labelledby="market-ai-drafts-title">
        <div className="market-ai-drafts-heading">
          <div>
            <span className="market-status-label">FROM YOUR CREATIVE ARCHIVE</span>
            <h2 id="market-ai-drafts-title">Books ready to become Market offers</h2>
            <p>Choose a book already analysed by BLINKITA AI. Its intelligence profile becomes the starting point for an editable listing draft. Your original file stays in the Archive.</p>
          </div>
          <button type="button" className="market-path-action" onClick={() => navigate("/world/library")}>OPEN CREATIVE ARCHIVE ↗</button>
        </div>

        {notice && <p className="market-draft-notice" role="status">{notice}</p>}

        {analysedBooks.length === 0 ? (
          <div className="market-draft-empty">
            <span aria-hidden="true">✦</span>
            <h3>Your analysed books will appear here</h3>
            <p>Import a PDF into Creative Archive and choose “Analyse Book with AI”. Once its Book Intelligence Profile is ready, you can turn it into a Market listing draft here.</p>
            <button type="button" className="market-path-action" onClick={() => navigate("/world/library")}>GO TO CREATIVE ARCHIVE ↗</button>
          </div>
        ) : (
          <div className="market-draft-grid">
            {analysedBooks.map(asset => {
              const intelligence = asset.bookIntelligence;
              const draft = drafts[asset.id];
              const isOpen = expandedId === asset.id;
              return (
                <article className="market-draft-card" key={asset.id}>
                  <span className="market-draft-eyebrow">{asset.marketDraft ? "SAVED PRIVATE DRAFT" : "AI ANALYSIS READY"}</span>
                  <h3>{intelligence.profile?.title || asset.name}</h3>
                  <p className="market-draft-summary">{intelligence.profile?.summary || "Book analysis available."}</p>
                  {intelligence.marketing?.positioning && <p className="market-draft-positioning"><strong>Suggested positioning</strong><br />{intelligence.marketing.positioning}</p>}
                  <div className="market-draft-actions">
                    <button type="button" className="market-path-action" onClick={() => draft ? setExpandedId(isOpen ? null : asset.id) : prepareListing(asset)}>
                      {draft ? (isOpen ? "CLOSE EDITOR" : "CONTINUE LISTING DRAFT") : "PREPARE MARKET DRAFT"}
                    </button>
                  </div>
                  {isOpen && draft && (
                    <div className="market-draft-editor">
                      <p className="market-editor-intro">AI has filled these fields using the book analysis. Edit the wording and add the commercial details only you can confirm. This remains a private draft.</p>
                      <label>LISTING TITLE<input value={draft.title || ""} onChange={event => updateDraft(asset.id, "title", event.target.value)} /></label>
                      <label>SUBTITLE<input value={draft.subtitle || ""} onChange={event => updateDraft(asset.id, "subtitle", event.target.value)} /></label>
                      <label>BOOK DESCRIPTION<textarea rows="5" value={draft.description || ""} onChange={event => updateDraft(asset.id, "description", event.target.value)} /></label>
                      <label>INTENDED READERS<textarea rows="3" value={draft.audience || ""} onChange={event => updateDraft(asset.id, "audience", event.target.value)} /></label>
                      <label>WHAT THE READER CAN EXPECT<textarea rows="3" value={draft.promise || ""} onChange={event => updateDraft(asset.id, "promise", event.target.value)} /></label>
                      <div className="market-editor-row">
                        <label>FORMAT<input value={draft.format || ""} onChange={event => updateDraft(asset.id, "format", event.target.value)} /></label>
                        <label>PRICE<input type="number" min="0" step="0.01" placeholder="Add your price" value={draft.price || ""} onChange={event => updateDraft(asset.id, "price", event.target.value)} /></label>
                        <label>CURRENCY<select value={draft.currency || "USD"} onChange={event => updateDraft(asset.id, "currency", event.target.value)}><option value="USD">USD</option><option value="EUR">EUR</option><option value="BZD">BZD</option><option value="GBP">GBP</option></select></label>
                      </div>
                      <p className="market-draft-source">Source: {asset.name}. The listing is linked to this original Creative Archive file.</p>
                      <button type="button" className="market-save-draft" disabled={savingId === asset.id} onClick={() => saveDraft(asset)}>{savingId === asset.id ? "SAVING..." : "SAVE PRIVATE MARKET DRAFT"}</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ExpandableSection
        className="market-paths-disclosure"
        eyebrow="YOUR NEXT EXCHANGE"
        title="Choose how you want to take part"
        description="Each pathway takes you to a working space in the BLINKITA ecosystem."
        defaultOpen
      >
        <section className="market-paths" aria-label="Blinkita Market pathways">
          {marketPaths.map((path) => (
            <article key={path.id} className="market-path-card">
              <span className="market-path-icon" aria-hidden="true">{path.icon}</span>
              <span className="market-path-status">{path.status}</span>
              <h3 className="market-path-title">{path.title}</h3>
              <p className="market-path-description">{path.description}</p>
              <button type="button" className="market-path-action" onClick={() => navigate(path.route)}>
                {path.action} <span aria-hidden="true">↗</span>
              </button>
            </article>
          ))}
        </section>
      </ExpandableSection>

      <ExpandableSection
        className="market-principle-disclosure"
        eyebrow="THE BLINKITA MARKET PRINCIPLE"
        title="Value finds connection."
        description="A market is more than a place where things are exchanged."
      >
        <p className="market-principle-copy">It is a living place where creators, offerings and people meet through meaningful contribution and exchange. We are building the foundations carefully, so that discovery, trust and transactions can work together.</p>
      </ExpandableSection>
    </main>
  );
}
