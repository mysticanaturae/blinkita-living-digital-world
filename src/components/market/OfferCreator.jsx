import React, { useEffect, useMemo, useState } from "react";
import { CreativeArchive } from "../../core/library/CreativeArchive";
import "./OfferCreator.css";

const OFFER_TYPES = [
  ["digital-product", "Digital product"],
  ["audio", "Audio / hypnosis"],
  ["course", "Course / learning programme"],
  ["service", "Personal service"],
  ["workshop", "Workshop"],
  ["retreat", "Retreat"],
  ["experience", "Experience"],
  ["other", "Other offering"]
];

const EMPTY = {
  title: "", type: "digital-product", summary: "", audience: "",
  outcome: "", contents: "", delivery: "", price: "", currency: "USD"
};

function suggestedType(asset) {
  if (asset.category === "audio") return "audio";
  if (asset.category === "video") return "course";
  if (asset.category === "document" && /\.pdf$/i.test(asset.name || "")) return "digital-product";
  return "other";
}

export default function OfferCreator() {
  const [assets, setAssets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    CreativeArchive.list()
      .then(items => { if (active) setAssets(items); })
      .catch(reason => { if (active) setError(reason.message || "Creative Archive could not be opened."); });
    return () => { active = false; };
  }, []);

  const selected = useMemo(() => assets.find(item => item.id === selectedId), [assets, selectedId]);
  const sourceItems = assets.filter(item => item.category !== "archive");

  function chooseSource(id) {
    setSelectedId(id);
    setNotice("");
    setError("");
    const asset = assets.find(item => item.id === id);
    if (!asset) { setDraft(EMPTY); return; }
    const saved = asset.offerDraft;
    setDraft(saved || {
      ...EMPTY,
      title: asset.bookIntelligence?.profile?.title || String(asset.name || "").replace(/\.[^.]+$/, ""),
      type: suggestedType(asset),
      summary: asset.bookIntelligence?.profile?.summary || asset.description || "",
      audience: asset.bookIntelligence?.fields?.audience || "",
      outcome: asset.bookIntelligence?.fields?.promise || "",
      contents: asset.bookIntelligence?.profile?.chapterSummaries?.map(item => item.title ? item.title + ": " + item.summary : item.summary).join("\n") || "",
      delivery: asset.category === "audio" ? "Digital audio file" : asset.category === "document" ? "Digital document / PDF" : "",
      price: "",
      currency: "USD"
    });
  }

  function update(field, value) {
    setDraft(current => ({ ...current, [field]: value }));
  }

  async function save() {
    if (!selected) {
      setError("Choose a source item from your Creative Archive first.");
      return;
    }
    if (!draft.title.trim()) {
      setError("Add a title before saving this offer draft.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = await CreativeArchive.update(selected.id, {
        offerDraft: {
          ...draft,
          status: "draft",
          sourceAssetId: selected.id,
          sourceFileName: selected.name,
          createdAt: selected.offerDraft?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      });
      if (!saved) throw new Error("The source item could not be updated.");
      setAssets(items => items.map(item => item.id === selected.id ? { ...item, offerDraft: { ...draft, status: "draft", sourceAssetId: selected.id, sourceFileName: selected.name } } : item));
      setNotice("Your private offer draft has been saved and linked to its original Archive item. It has not been published.");
    } catch (reason) {
      setError(reason.message || "The offer draft could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="offer-creator" aria-labelledby="offer-creator-title">
      <div className="offer-creator-heading">
        <div>
          <span className="market-status-label">ONE CREATOR WORKSPACE · MANY OFFER TYPES</span>
          <h2 id="offer-creator-title">BLINKITA OFFER CREATOR</h2>
          <p>Turn an existing creation, recording, learning resource or experience into a clear offer. Start with what is already in your Creative Archive, then shape the details at your own pace.</p>
        </div>
      </div>

      <div className="offer-creator-layout">
        <aside className="offer-source-panel">
          <h3>CHOOSE YOUR SOURCE</h3>
          <p>Select the item this offer is based on. The original stays unchanged.</p>
          {sourceItems.length ? (
            <div className="offer-source-list">
              {sourceItems.map(item => (
                <button type="button" key={item.id} className={selectedId === item.id ? "offer-source-item is-selected" : "offer-source-item"} onClick={() => chooseSource(item.id)}>
                  <span className="offer-source-kind">{item.category || "creation"}</span>
                  <strong>{item.name}</strong>
                  <span>{item.offerDraft ? "PRIVATE DRAFT SAVED" : item.bookIntelligence?.profile ? "BOOK ANALYSIS READY" : "CREATE OFFER DRAFT"}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="offer-source-empty">
              <strong>Your Archive is ready for your first source.</strong>
              <p>Import a PDF, audio recording, video, document or other creation into Creative Archive to begin.</p>
            </div>
          )}
        </aside>

        <div className="offer-form-panel">
          {!selected ? (
            <div className="offer-form-empty">
              <span aria-hidden="true">✧</span>
              <h3>Your offer begins with a creation</h3>
              <p>Choose an item on the left. BLINKITA will bring forward the information already available and give you a simple place to complete the offer.</p>
            </div>
          ) : (
            <>
              <div className="offer-form-source">
                <span>LINKED SOURCE</span>
                <strong>{selected.name}</strong>
                <small>Your source file remains in Creative Archive. This is a separate offer draft.</small>
              </div>
              <div className="offer-form-grid">
                <label>OFFER TITLE<input value={draft.title} onChange={event => update("title", event.target.value)} placeholder="Give your offer a clear name" /></label>
                <label>OFFER TYPE<select value={draft.type} onChange={event => update("type", event.target.value)}>{OFFER_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="offer-form-wide">WHAT IS THIS OFFER ABOUT?<textarea rows="4" value={draft.summary} onChange={event => update("summary", event.target.value)} placeholder="Describe what you are offering in your own words. You can refine this later." /></label>
                <label className="offer-form-wide">WHO IS IT FOR?<textarea rows="3" value={draft.audience} onChange={event => update("audience", event.target.value)} placeholder="Describe the people who are likely to value this." /></label>
                <label className="offer-form-wide">WHAT CAN THEY EXPECT OR EXPERIENCE?<textarea rows="3" value={draft.outcome} onChange={event => update("outcome", event.target.value)} placeholder="Describe the value, experience or practical outcome. Avoid promises you cannot guarantee." /></label>
                <label className="offer-form-wide">WHAT IS INCLUDED?<textarea rows="3" value={draft.contents} onChange={event => update("contents", event.target.value)} placeholder="List the contents, sessions, materials or key parts." /></label>
                <label>DELIVERY / FORMAT<input value={draft.delivery} onChange={event => update("delivery", event.target.value)} placeholder="PDF, audio, online, in person..." /></label>
                <div className="offer-price-fields">
                  <label>PRICE<input type="number" min="0" step="0.01" value={draft.price} onChange={event => update("price", event.target.value)} placeholder="Optional" /></label>
                  <label>CURRENCY<select value={draft.currency} onChange={event => update("currency", event.target.value)}><option>USD</option><option>EUR</option><option>BZD</option><option>GBP</option></select></label>
                </div>
              </div>
              {notice && <p className="offer-feedback" role="status">{notice}</p>}
              {error && <p className="offer-feedback is-error" role="alert">{error}</p>}
              <div className="offer-form-footer">
                <p>All fields are editable and can remain empty while you are shaping the idea. Saving creates a private draft only. Public listings and payments are not enabled here.</p>
                <button type="button" className="market-save-draft" onClick={save} disabled={busy}>{busy ? "SAVING..." : "SAVE PRIVATE OFFER DRAFT"}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
