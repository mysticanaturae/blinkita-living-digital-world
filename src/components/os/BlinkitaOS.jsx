import { Link } from "react-router-dom";
import "./BlinkitaOS.css";
import ExpandableSection from "../shared/ExpandableSection";
import LivingIntelligencePanel from "../intelligence/LivingIntelligencePanel";

const dimensions = [
  {
    id: "creator",
    number: "01",
    title: "CREATOR DIMENSION™",
    question: "WHO CREATES?",
    text: "The human and the Creator are the starting point of the system.",
    route: "/world/creator",
    label: "EXPLORE CREATOR SPACE™"
  },
  {
    id: "world",
    number: "02",
    title: "WORLD DIMENSION™",
    question: "WHAT IS CREATED?",
    text: "Living Worlds™ give ideas identity, purpose, structure and a place to evolve.",
    route: "/world/living-worlds",
    label: "EXPLORE LIVING WORLDS™"
  },
  {
    id: "evolution",
    number: "03",
    title: "EVOLUTION DIMENSION™",
    question: "HOW DOES IT KEEP BECOMING?",
    text: "A living system learns, adapts, renews and continues becoming.",
    route: "/world/timeline",
    label: "EXPLORE EVOLUTION & TIME"
  }
];

const layers = [
  ["01", "CREATOR LAYER™", "WHO CREATES?", "Creator identity, space, vision, creative development and memory.", "/world/creator"],
  ["02", "WORLD LAYER™", "WHAT IS CREATED?", "Living World™ structure, identity, purpose, lifecycle and evolution.", "/world/living-worlds"],
  ["03", "JOURNEY LAYER™", "HOW DO WE MOVE?", "Discovery, progression, transformation pathways and meaningful experiences.", "/world/timeline"],
  ["04", "EXPERIENCE LAYER™", "HOW DO WE EXPERIENCE?", "Interaction, participation, meaning, reflection and transformation.", "/world/academy"],
  ["05", "KNOWLEDGE & MEMORY LAYER™", "WHAT IS REMEMBERED?", "Information, history, discoveries, learning, decisions and continuity.", "/world/living-memory"],
  ["06", "CONNECTION LAYER™", "WHAT CONNECTS?", "Relationships, networks, communities, collaboration and Living Network™.", "/world/community"],
  ["07", "VALUE LAYER™", "WHAT IS CONTRIBUTED?", "Contribution, exchange, participation models and sustainable ecosystems.", "/world/market"],
  ["08", "GOVERNANCE LAYER™", "WHAT PROTECTS THE SYSTEM?", "Trust, dignity, transparency, ethics and human sovereignty.", "/world/method"],
  ["09", "LEGACY LAYER™", "WHAT CONTINUES?", "Preservation, transmission and continuity beyond the original creator.", "/world/library"],
  ["10", "EVOLUTION LAYER™", "HOW DOES IT KEEP BECOMING?", "Learning, adaptation, renewal and continuous becoming.", "/world/timeline"]
];

const systems = [
  ["CORE ARCHITECTURE", "The structural foundation of BLINKITA OS™.", "/world/os"],
  ["CREATOR & WORLD", "The relationship between Creators™ and Living Worlds™.", "/world/creator"],
  ["EXPERIENCE", "How humans enter, navigate and experience Living Worlds™.", "/world/academy"],
  ["KNOWLEDGE & INTELLIGENCE", "How information becomes evolving understanding.", "/world/living-memory"],
  ["CONNECTION", "Relationships between people, creators and worlds.", "/world/community"],
  ["VALUE", "Contribution, participation and exchange.", "/world/market"],
  ["RESPONSIBILITY", "Governance, ethics, participation and accessibility.", "/world/method"],
  ["CONTINUITY & EVOLUTION", "How Living Systems™ continue through time.", "/world/timeline"]
];

const portals = [
  ["MY BLINKITA ACCOUNT", "/world/account"],
  ["BLINKITA METHOD™", "/world/method"],
  ["BLINKITA OS™", "/world/os"],
  ["BLINKITA AI™", "/world/ai"],
  ["CREATOR SPACE™", "/world/creator"],
  ["WORLD BUILDER™", "/world/world-builder"],
  ["BLINKITA ACADEMY™", "/world/academy"],
  ["BLINKITA STUDIO™", "/world/studio"],
  ["LIVING WORLDS™", "/world/living-worlds"],
  ["LIVING MEMORY™", "/world/living-memory"],
  ["MARKET™", "/world/market"],
  ["TIMELINE™", "/world/timeline"],
  ["LIBRARY™", "/world/library"],
  ["COMMUNITY™", "/world/community"],
  ["BLINKITA ECOSYSTEM™", "/world/ecosystem"]
];

export default function BlinkitaOS() {
  return (
    <main className="blinkita-os">
      <div className="os-disclosure-stack">
        <ExpandableSection
          className="os-hero-disclosure"
          titleAs="h1"
          eyebrow="BLINKITA OS™"
          title="THE LIVING OPERATING SYSTEM OF CREATION™"
          description="A living architecture for humans, ideas and evolving worlds."
        >
          <div className="os-hero-copy">
            <p className="os-lead">
              BLINKITA OS™ is the living operating system architecture designed
              to support the creation, development and evolution of Living Worlds™.
            </p>
            <p className="os-sublead">
              It is not only software. It is not only a digital platform.
              It is an architectural model where humans, ideas and systems
              can evolve together.
            </p>
          </div>
        </ExpandableSection>

        <ExpandableSection
          className="os-creation-disclosure"
          eyebrow="THE ARCHITECTURE OF CREATION"
          title="From human intention to continuous evolution"
          description="Follow the connected stages through which an idea becomes a living, evolving world."
        >
          <div className="os-flow">
            {["HUMAN", "CREATOR™", "CREATOR SPACE™", "LIVING WORLD™", "JOURNEY™", "EXPERIENCE™", "KNOWLEDGE + MEMORY™", "CONNECTION™", "CONTRIBUTION™", "VALUE EXCHANGE™", "LEGACY™", "EVOLUTION™"].map((item, index, items) => (
              <span className="os-flow-step" key={item}>
                <strong>{item}</strong>
                {index < items.length - 1 && <i aria-hidden="true">↓</i>}
              </span>
            ))}
          </div>
          <p className="os-flow-statement">The system is designed around creation itself.</p>
        </ExpandableSection>

        <ExpandableSection
          className="os-dimensions-disclosure"
          eyebrow="THREE FUNDAMENTAL DIMENSIONS"
          title="One system. Three dimensions."
          description="The human Creator, the world being created and the evolution that keeps it alive."
        >
          <div className="os-dimension-grid">
            {dimensions.map((item) => (
              <article className="os-dimension-card" key={item.id}>
                <div className="os-card-number">{item.number}</div>
                <h3>{item.title}</h3>
                <div className="os-card-question">{item.question}</div>
                <p>{item.text}</p>
                <Link to={item.route}>{item.label} <span aria-hidden="true">↗</span></Link>
              </article>
            ))}
          </div>
        </ExpandableSection>

        <ExpandableSection
          className="os-layers-disclosure"
          eyebrow="THE 10 LIVING OS LAYERS™"
          title="The layers that hold the ecosystem together"
          description="Ten connected functions give the system structure, continuity and room to evolve."
        >
          <div className="os-layer-grid">
            {layers.map(([number, title, question, text, route]) => (
              <article className="os-layer-card" key={number}>
                <div className="os-card-number">{number}</div>
                <h3>{title}</h3>
                <div className="os-card-question">{question}</div>
                <p>{text}</p>
                <Link to={route}>EXPLORE <span aria-hidden="true">↗</span></Link>
              </article>
            ))}
          </div>
        </ExpandableSection>

        <ExpandableSection
          className="os-systems-disclosure"
          eyebrow="SYSTEM ARCHITECTURE"
          title="The connected parts of BLINKITA"
          description="Explore the spaces and structures that make up the living operating system."
        >
          <div className="os-system-grid">
            {systems.map(([title, text, route]) => (
              <Link className="os-system-card" to={route} key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
                <span>EXPLORE <b aria-hidden="true">↗</b></span>
              </Link>
            ))}
          </div>
        </ExpandableSection>

        <ExpandableSection
          className="os-philosophy-disclosure"
          eyebrow="DEVELOPMENT PHILOSOPHY"
          title="Architecture first. Evolution always."
          description="A clear order of priorities keeps purpose, experience and technology in their proper relationship."
        >
          <div className="os-philosophy-flow">
            <strong>ARCHITECTURE FIRST</strong>
            <span aria-hidden="true">↓</span>
            <strong>EXPERIENCE SECOND</strong>
            <span aria-hidden="true">↓</span>
            <strong>TECHNOLOGY THIRD</strong>
            <span aria-hidden="true">↓</span>
            <strong>EVOLUTION ALWAYS</strong>
          </div>
          <p className="os-philosophy-copy">
            The architecture defines the purpose. The experience defines the relationship.
            Technology enables implementation. Evolution keeps the system alive.
          </p>
        </ExpandableSection>

        <ExpandableSection
          className="os-principles-disclosure"
          eyebrow="HUMAN PRINCIPLES"
          title="Technology in service of human possibility"
          description="The system is designed to support people without taking their place."
        >
          <div className="os-principles">
            <article>
              <div className="os-section-label">HUMAN-CENTERED PRINCIPLE™</div>
              <p>Technology should expand human possibility, not create unnecessary barriers.</p>
            </article>
            <article>
              <div className="os-section-label">HUMAN SOVEREIGNTY PRINCIPLE™</div>
              <p>BLINKITA OS™ may organize, remember, reveal patterns and suggest possibilities.</p>
              <p>It does not replace human judgment, define personal meaning, control decisions or remove responsibility.</p>
            </article>
          </div>
        </ExpandableSection>

        <ExpandableSection
          className="os-intelligence-disclosure"
          eyebrow="LIVING INTELLIGENCE™"
          title="Talk to your world"
          description="Explore the intelligence connection and the relationship between conversation, memory and evolution."
        >
          <LivingIntelligencePanel worldId="os" />
        </ExpandableSection>

        <ExpandableSection
          className="os-portals-disclosure"
          eyebrow="THE BLINKITA PORTALS"
          title="One ecosystem. Connected spaces."
          description="Open the part of BLINKITA that supports the work you want to explore."
        >
          <div className="os-portal-grid">
            {portals.map(([title, route]) => (
              <Link to={route} className="os-portal-card" key={route}>
                {title}
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </ExpandableSection>
      </div>

      <section className="os-sovereignty">
        <div className="os-sovereignty-mark" aria-hidden="true">✦</div>
        <h2>THE CREATOR™ REMAINS SOVEREIGN.</h2>
        <p>The system can support creation. It cannot replace the Creator.</p>
      </section>
    </main>
  );
}
