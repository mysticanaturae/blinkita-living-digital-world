import React, { useState } from "react";
import { StudioProjects } from "../../core/studio/StudioProjects";
import "./CreationDiscovery.css";

const FORMATS=[["open","Surprise me"],["book","Book or ebook"],["hypnosis","Hypnosis or guided audio"],["audio","Audio programme or series"],["course","Online course"],["workbook","Workbook or journal"],["digital-product","Another digital product"]];

export default function CreationDiscovery({onCreated}) {
 const [brief,setBrief]=useState("");
 const [preference,setPreference]=useState("open");
 const [ideas,setIdeas]=useState([]);
 const [welcome,setWelcome]=useState("");
 const [busy,setBusy]=useState(false);
 const [savingId,setSavingId]=useState("");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 async function discover() {
  setBusy(true);setError("");setNotice("");setIdeas([]);
  try {
   const response=await fetch("/api/book-assistant",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({action:"discover-ideas",discovery:{brief,preference}})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok) throw new Error(result.error||"Ideas could not be prepared. Please try again.");
   setIdeas(result.discovery?.ideas||[]);setWelcome(result.discovery?.welcome||"Here are several directions you can explore.");
  } catch(reason) {setError(reason.message||"BLINKITA AI could not prepare ideas right now.");}
  finally {setBusy(false);}
 }
 function createProject(idea) {
  setSavingId(idea.id);setError("");
  const isBook=idea.format==="book";
  const project=StudioProjects.create({
   title:idea.title,type:isBook?"book":"other",brief:idea.concept,
   creationType:idea.format,creationLabel:idea.formatLabel||idea.format,
   creationPlan:{source:"ai-idea-discovery",format:idea.format,concept:idea.concept,audience:idea.audience,readerNeed:idea.readerNeed,promise:idea.promise,outline:idea.outline,whyItFits:idea.whyItFits,firstStep:idea.firstStep,creatorInput:idea.creatorInput,approvedByCreator:true,createdAt:new Date().toISOString()}
  });
  if(!project){setError("Your idea could not be saved in this browser. Check available storage and try again.");setSavingId("");return;}
  setNotice("Your idea is now a saved creation project. You can develop it step by step.");
  setSavingId("");onCreated?.(project);
 }
 return <section className="creation-discovery" aria-labelledby="creation-discovery-title">
  <div className="creation-discovery-intro">
   <span className="studio-section-eyebrow">BLINKITA AI CREATION STUDIO</span>
   <h2 id="creation-discovery-title">You do not need to arrive with an idea.</h2>
   <p>Tell us what interests you, what you know, what you have lived or what you would love to explore. If you have no clear direction yet, leave the field empty. BLINKITA AI can suggest different kinds of creations to begin with.</p>
  </div>
  <div className="creation-discovery-form">
   <label className="creation-discovery-label" htmlFor="creation-discovery-brief">WHAT WOULD YOU LIKE BLINKITA AI TO KNOW ABOUT YOU?</label>
   <textarea id="creation-discovery-brief" rows={4} maxLength={5000} value={brief} onChange={event=>setBrief(event.target.value)} placeholder="Your interests, skills, experience, subjects you love, questions people ask you, or something you wish existed... You can also leave this empty." />
   <div className="creation-discovery-controls">
    <label><span>WHAT KIND OF CREATION INTERESTS YOU?</span><select value={preference} onChange={event=>setPreference(event.target.value)}>{FORMATS.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
    <button type="button" className="studio-primary-button" onClick={discover} disabled={busy}>{busy?"EXPLORING POSSIBILITIES...":"✦ DISCOVER MY IDEAS"}</button>
   </div>
   <p className="creation-discovery-privacy">Your description is sent to the connected AI provider only when you choose Discover. No Creative Archive files are read or sent in this step.</p>
   {error&&<p className="creation-discovery-error" role="alert">{error}</p>}
   {notice&&<p className="creation-discovery-notice" role="status">{notice}</p>}
  </div>
  {ideas.length>0&&<div className="creation-discovery-results">
   <div className="creation-discovery-results-heading"><div><span className="studio-section-eyebrow">YOUR FIRST DIRECTIONS</span><h3>{welcome}</h3><p>Choose a direction that feels worth exploring. Nothing is published, and you can change the plan later.</p></div><button type="button" className="studio-secondary-button" onClick={discover} disabled={busy}>GENERATE NEW IDEAS</button></div>
   <div className="creation-discovery-grid">{ideas.map((idea,index)=><article className="creation-idea-card" key={idea.id}>
    <div className="creation-idea-topline"><span>0{index+1}</span><span>{idea.formatLabel}</span></div>
    <h4>{idea.title}</h4><p className="creation-idea-concept">{idea.concept}</p>
    <div className="creation-idea-detail"><strong>WHO IT COULD SERVE</strong><p>{idea.audience||"To be explored with you."}</p></div>
    <div className="creation-idea-detail"><strong>THE NEED IT ADDRESSES</strong><p>{idea.readerNeed||"To be clarified."}</p></div>
    <div className="creation-idea-detail"><strong>WHAT IT COULD INCLUDE</strong><ul>{(idea.outline||[]).map((item,i)=><li key={i}>{item}</li>)}</ul></div>
    <div className="creation-idea-detail"><strong>WHY THIS DIRECTION</strong><p>{idea.whyItFits||"An exploratory possibility."}</p></div>
    <div className="creation-idea-detail"><strong>YOUR FIRST SMALL STEP</strong><p>{idea.firstStep||"Choose one part you would enjoy developing."}</p></div>
    {idea.creatorInput?.length>0&&<details className="creation-idea-questions"><summary>Details to decide later</summary><ul>{idea.creatorInput.map((item,i)=><li key={i}>{item}</li>)}</ul></details>}
    <button type="button" className="studio-primary-button" onClick={()=>createProject(idea)} disabled={Boolean(savingId)}>{savingId===idea.id?"SAVING PROJECT...":"START THIS CREATION →"}</button>
   </article>)}</div>
  </div>}
 </section>;
}
