import React, { useEffect, useMemo, useState } from "react";
import { CreativeArchive } from "../../core/library/CreativeArchive";
import { createEvent } from "../../core/events/EventFactory.js";
import { emit } from "../../core/events/EventBus.js";
import { EventTypes } from "../../core/events/EventTypes.js";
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


async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result || "");
      resolve(value.slice(value.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("The audio segment could not be prepared for transcription."));
    reader.readAsDataURL(blob);
  });
}

async function waitForMediaSegment(media, seconds) {
  const target = media.currentTime + seconds;
  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      media.removeEventListener("timeupdate", checkTime);
      media.removeEventListener("ended", finish);
      resolve();
    };
    const checkTime = () => {
      if (media.currentTime >= target || media.ended) finish();
    };
    const timer = setTimeout(finish, seconds * 1000 + 12000);
    media.addEventListener("timeupdate", checkTime);
    media.addEventListener("ended", finish);
  });
}

async function transcribeLocalMedia(blob, category, onProgress) {
  const media = document.createElement(category === "video" || blob.type.startsWith("video/") ? "video" : "audio");
  const objectUrl = URL.createObjectURL(blob);
  media.preload = "auto";
  media.src = objectUrl;
  media.playsInline = true;
  try {
    await new Promise((resolve, reject) => {
      media.onloadedmetadata = resolve;
      media.onerror = () => reject(new Error("This media file could not be opened by the browser."));
    });
    const capture = media.captureStream || media.mozCaptureStream;
    if (!capture || typeof MediaRecorder === "undefined") {
      throw new Error("This browser cannot extract audio from local media. Use a recent version of Chrome or Edge, or add a transcript manually.");
    }
    const stream = capture.call(media);
    const audioTracks = stream.getAudioTracks();
    if (!audioTracks.length) throw new Error("No audio track was found in this media file.");
    const audioStream = new MediaStream(audioTracks);
    const mimeCandidates = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
    const mimeType = mimeCandidates.find(type => MediaRecorder.isTypeSupported(type));
    const transcriptParts = [];
    let segment = 0;
    await media.play();
    while (!media.ended) {
      const recorder = new MediaRecorder(audioStream, mimeType ? { mimeType } : undefined);
      const chunks = [];
      const stopped = new Promise(resolve => {
        recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
      });
      const startTime = media.currentTime;
      recorder.start();
      await waitForMediaSegment(media, 30);
      if (recorder.state !== "inactive") recorder.stop();
      const audioChunk = await stopped;
      if (audioChunk.size) {
        const audio = await blobToBase64(audioChunk);
        const response = await fetch("/api/book-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ action: "transcribe-media", audio: { audio, mediaType: audioChunk.type || "audio/webm" } })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "A media segment could not be transcribed.");
        if (result.transcript?.text) transcriptParts.push(result.transcript.text.trim());
      }
      segment += 1;
      onProgress?.("TRANSCRIBING · SEGMENT " + segment + " · " + Math.floor(media.currentTime / 60) + " MINUTES PROCESSED");
      if (media.ended || media.currentTime <= startTime) break;
    }
    media.pause();
    stream.getTracks().forEach(track => track.stop());
    const transcript = transcriptParts.join("\n\n").trim();
    if (!transcript) throw new Error("No speech could be recognised in this media file.");
    return transcript;
  } finally {
    media.pause();
    media.removeAttribute("src");
    URL.revokeObjectURL(objectUrl);
  }
}

export default function OfferCreator() {
  const [assets, setAssets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(EMPTY);
  const [sourceMaterial, setSourceMaterial] = useState("");
  const [mediaTranscript, setMediaTranscript] = useState("");
  const [transcribeBusy, setTranscribeBusy] = useState(false);
  const [transcribeProgress, setTranscribeProgress] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState(null);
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

  useEffect(() => {
    const asset = assets.find(item => item.id === selectedId);
    if (!asset) return undefined;
    const isPlainText = /^text\/(plain|markdown|csv)$/i.test(asset.type || "") || /\.(txt|md|csv)$/i.test(asset.name || "");
    if (!isPlainText) return undefined;
    let active = true;
    CreativeArchive.get(asset.id)
      .then(record => record?.blob?.text?.())
      .then(content => {
        if (active && typeof content === "string" && content.trim()) {
          setSourceMaterial(current => [current, content.slice(0, 120000)].filter(Boolean).join("\n\n"));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [selectedId]);

  const sourceItems = assets.filter(item => item.category !== "archive");

  async function chooseSource(id) {
    setSelectedId(id);
    setNotice("");
    setError("");
    const asset = assets.find(item => item.id === id);
    if (!asset) { setDraft(EMPTY); setSourceMaterial(""); setAiResult(null); return; }
    const saved = asset.offerDraft;
    setAiResult(saved?.aiPreparation || null);
    setMediaTranscript(saved?.mediaTranscript || "");
    const intelligence = asset.bookIntelligence;
    setSourceMaterial([asset.description || "", (asset.tags || []).join(", "), intelligence?.profile?.summary || "", ...(intelligence?.profile?.chapterSummaries || []).map(chapter => [chapter.title, chapter.summary].filter(Boolean).join(": ")), saved?.mediaTranscript || ""].filter(Boolean).join("\n\n"));
    setDraft(saved || {
      ...EMPTY,
      title: asset.bookIntelligence?.profile?.title || String(asset.name || "").replace(/\.[^.]+$/, ""),
      type: suggestedType(asset),
      summary: intelligence?.profile?.summary || asset.description || "",
      audience: intelligence?.fields?.audience || "",
      outcome: intelligence?.fields?.promise || "",
      contents: asset.bookIntelligence?.profile?.chapterSummaries?.map(item => item.title ? item.title + ": " + item.summary : item.summary).join("\n") || "",
      delivery: asset.category === "audio" ? "Digital audio file" : asset.category === "document" ? "Digital document / PDF" : "",
      price: "",
      currency: "USD"
    });
  }

  function update(field, value) {
    setDraft(current => ({ ...current, [field]: value }));
  }


  async function transcribeSelectedMedia() {
    if (!selected || !["audio", "video"].includes(selected.category)) return;
    setTranscribeBusy(true);
    setTranscribeProgress("OPENING ORIGINAL MEDIA");
    setError("");
    setNotice("");
    try {
      const record = await CreativeArchive.get(selected.id);
      if (!record?.blob) throw new Error("The original media file could not be found in Creative Archive.");
      const transcript = await transcribeLocalMedia(record.blob, selected.category, setTranscribeProgress);
      setMediaTranscript(transcript);
      setSourceMaterial(current => [current.replace(mediaTranscript, "").trim(), transcript].filter(Boolean).join("\n\n"));
      setNotice("The media has been transcribed. Review the transcript below, then prepare the offer with BLINKITA AI.");
      setTranscribeProgress("TRANSCRIPTION COMPLETE");
    } catch (reason) {
      setError(reason.message || "Media transcription failed.");
      setTranscribeProgress("");
    } finally {
      setTranscribeBusy(false);
    }
  }

  async function prepareWithAI() {
    if (!selected) return;
    setAiBusy(true);
    setError("");
    setNotice("");
    setAiResult(null);
    try {
      const response = await fetch("/api/book-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "prepare-offer",
          offer: {
            title: draft.title,
            type: draft.type,
            sourceName: selected.name,
            description: selected.description || "",
            tags: (selected.tags || []).join(", "),
            material: sourceMaterial
          }
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "AI could not prepare this offer.");
      const prepared = result.draft;
      setDraft(current => ({
        ...current,
        title: prepared.offer.title || current.title,
        type: prepared.offer.type || current.type,
        summary: prepared.offer.summary || current.summary,
        audience: prepared.offer.audience || current.audience,
        outcome: prepared.offer.outcome || current.outcome,
        contents: prepared.offer.contents || current.contents,
        delivery: prepared.offer.delivery || current.delivery
      }));
      setAiResult(prepared);
      setNotice("AI has prepared an editable offer draft from the source material. Review all details before saving.");
    } catch (reason) {
      setError(reason.message || "AI offer preparation failed.");
    } finally {
      setAiBusy(false);
    }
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
          mediaTranscript,
          status: "draft",
          sourceAssetId: selected.id,
          sourceFileName: selected.name,
          createdAt: selected.offerDraft?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      });
      if (!saved) throw new Error("The source item could not be updated.");
      emit(EventTypes.MARKET_DRAFT_SAVED, createEvent({
        type: EventTypes.MARKET_DRAFT_SAVED,
        source: "OfferCreator",
        payload: {
          sourceAssetId: selected.id,
          sourceFileName: selected.name,
          draftKind: "offer",
          status: "draft",
          savedAt: new Date().toISOString()
        }
      }));
      setAssets(items => items.map(item => item.id === selected.id ? { ...item, offerDraft: { ...draft, aiPreparation: aiResult, status: "draft", sourceAssetId: selected.id, sourceFileName: selected.name } } : item));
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
              <div className="offer-ai-source">
                <label htmlFor="offer-source-material">SOURCE MATERIAL FOR AI</label>
                <p>BLINKITA can extract speech from audio and video files in your Archive. The original stays unchanged. Audio is processed in short segments through the connected AI transcription service. Playback runs in real time while the transcript is created.</p>
                {["audio", "video"].includes(selected.category) && <div className="offer-media-transcription">
                  <button type="button" className="market-save-draft" onClick={transcribeSelectedMedia} disabled={transcribeBusy}>{transcribeBusy ? "TRANSCRIBING MEDIA..." : mediaTranscript ? "↻ TRANSCRIBE AGAIN" : "✧ TRANSCRIBE ORIGINAL MEDIA"}</button>
                  {transcribeProgress && <p role="status">{transcribeProgress}</p>}
                  {mediaTranscript && <p>TRANSCRIPT READY · {mediaTranscript.length.toLocaleString()} CHARACTERS</p>}
                </div>}
                <textarea id="offer-source-material" rows="6" value={sourceMaterial} onChange={event => setSourceMaterial(event.target.value)} placeholder="Paste a transcript, programme outline, session description, course lessons or a detailed explanation of what is included..." />
                <button type="button" className="market-save-draft" onClick={prepareWithAI} disabled={aiBusy || transcribeBusy}>{aiBusy ? "PREPARING OFFER..." : "✧ PREPARE OFFER WITH AI"}</button>
              </div>
              {aiResult && <div className="offer-ai-results"><h3>AI MARKETING STARTER</h3>{aiResult.offer.positioning && <p><strong>Positioning:</strong> {aiResult.offer.positioning}</p>}{aiResult.offer.keyBenefits?.length > 0 && <div><strong>Key value points</strong><ul>{aiResult.offer.keyBenefits.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}{aiResult.offer.questionsForCreator?.length > 0 && <div><strong>Needs your confirmation</strong><ul>{aiResult.offer.questionsForCreator.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}{aiResult.marketing.shortDescription && <div><strong>Short listing description</strong><p>{aiResult.marketing.shortDescription}</p></div>}{aiResult.marketing.socialPost && <div><strong>Social post draft</strong><p>{aiResult.marketing.socialPost}</p></div>}{aiResult.marketing.emailSubject && <div><strong>Email idea</strong><p>{aiResult.marketing.emailSubject}</p><p>{aiResult.marketing.emailBody}</p></div>}</div>}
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
                <button type="button" className="market-save-draft" onClick={save} disabled={busy || transcribeBusy}>{busy ? "SAVING..." : "SAVE PRIVATE OFFER DRAFT"}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
