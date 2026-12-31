import React from "react";
import "./BlinkitaAcademy.css";
import ExpandableSection from "../shared/ExpandableSection";
import academyCurriculum from "./academyCurriculum";

const academyPaths = [
  {
    id: "idea",
    icon: "💡",
    title: "I HAVE AN IDEA",
    description: "Turn a feeling, thought or spark into a clear idea."
  },
  {
    id: "write",
    icon: "✍️",
    title: "I WANT TO WRITE",
    description: "Learn how ideas become books, stories, articles and words."
  },
  {
    id: "visual",
    icon: "🎨",
    title: "I WANT TO CREATE VISUALLY",
    description: "Learn how ideas become images, identities and visual worlds."
  },
  {
    id: "video",
    icon: "🎬",
    title: "I WANT TO MAKE VIDEO",
    description: "Learn how ideas become moving stories and experiences."
  },
  {
    id: "build",
    icon: "🌐",
    title: "I WANT TO BUILD",
    description: "Learn how an idea becomes a digital world, website or application."
  },
  {
    id: "publish",
    icon: "🚀",
    title: "I AM READY TO SHARE",
    description: "Learn how to prepare, publish and bring your creation into the world."
  }
];

export default function BlinkitaAcademy() {
  return (
    <main className="blinkita-academy">
      <section className="academy-header">
        <div className="academy-kicker">
          BLINKITA ACADEMY™
        </div>

        <h1>LEARN BY CREATING</h1>
        <p>Start with the world you want to bring into existence. Discover the knowledge and skills that can help you shape it.</p>

      </section>

      <ExpandableSection
        className="academy-paths-disclosure"
        eyebrow="YOUR LEARNING PATH"
        title="Choose what you want to learn"
        description="Choose the direction that matches the idea or skill you want to explore."
      >
        <section
          className="academy-paths"
          aria-label="Blinkita Academy learning paths"
        >
          {academyPaths.map((path) => (
            <details
              key={path.id}
              className="academy-path-card"
            >
              <summary className="academy-path-summary">
                <span className="academy-path-icon" aria-hidden="true">
                  {path.icon}
                </span>
                <span className="academy-path-title">
                  {path.title}
                </span>
                <span className="academy-path-toggle" aria-hidden="true">+</span>
              </summary>
              <div className="academy-path-description">
                {path.description}
              </div>
            </details>
          ))}
        </section>
      </ExpandableSection>

      <section className="academy-curriculum" aria-labelledby="academy-curriculum-title">
        <div className="academy-curriculum-heading">
          <span className="academy-curriculum-eyebrow">YOUR FIRST LEARNING JOURNEYS</span>
          <h2 id="academy-curriculum-title">Learn something. Put it into practice.</h2>
          <p>Begin with a guided foundation, explore living-time knowledge or take an idea from first thought to a practical creation.</p>
        </div>

        <div className="academy-programs">
          {academyCurriculum.map((program) => (
            <details className="academy-program" key={program.id}>
              <summary className="academy-program-summary">
                <span className="academy-program-number">{program.number}</span>
                <span className="academy-program-main">
                  <span className="academy-program-level">{program.level}</span>
                  <span className="academy-program-title">{program.title}</span>
                  <span className="academy-program-subtitle">{program.subtitle}</span>
                </span>
                <span className="academy-program-toggle" aria-hidden="true">+</span>
              </summary>
              <div className="academy-program-content">
                <p className="academy-program-outcome"><strong>LEARNING OUTCOME</strong>{program.outcome}</p>
                <div className="academy-program-modules">
                  {program.modules.map((module, index) => (
                    <details className="academy-module" key={module.title}>
                      <summary>
                        <span>MODULE {String(index + 1).padStart(2, "0")}</span>
                        <strong>{module.title}</strong>
                        <span className="academy-module-toggle" aria-hidden="true">+</span>
                      </summary>
                      <ol>
                        {module.lessons.map((lesson) => <li key={lesson}>{lesson}</li>)}
                      </ol>
                    </details>
                  ))}
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="academy-featured-lesson" aria-labelledby="academy-first-lesson-title">
        <div className="academy-featured-lesson-heading">
          <span className="academy-curriculum-eyebrow">YOUR FIRST LESSON · START HERE</span>
          <h2 id="academy-first-lesson-title">What is a Living Digital World?</h2>
          <p>A starting point for understanding the idea behind the BLINKITA ecosystem.</p>
        </div>
        <details className="academy-article">
          <summary>
            <span>READ THE LESSON</span>
            <span className="academy-article-toggle" aria-hidden="true">+</span>
          </summary>
          <article className="academy-article-body">
            <p className="academy-article-lead">A digital world can be more than a collection of pages, tools and files. It can become a structured place where your ideas, knowledge, projects and creative work have room to develop over time.</p>

            <h3>From scattered tools to a connected space</h3>
            <p>Many people create across many different places. Notes sit in one application, images in another, plans in a document, conversations in a message thread and finished work somewhere else. Each tool may be useful on its own, but the larger picture can become difficult to follow.</p>
            <p>The idea of a Living Digital World begins with a different question: what if the parts of your creative life could be organised around the world you are building, rather than around the tools you happen to use?</p>

            <h3>A world has context</h3>
            <p>A meaningful project has a reason for existing. It has an intention, a direction, decisions, materials and a history. When these pieces remain connected, it becomes easier to return to an idea, understand why a choice was made and continue without starting from zero each time.</p>
            <p>Context is what turns a folder of disconnected materials into a coherent body of work. It helps you see not only what you have created, but how the creation has changed.</p>

            <h3>A world evolves through use</h3>
            <p>A Living World is not expected to be complete from the beginning. It may start with a question, a rough idea or a simple intention. As you explore, you add knowledge, make decisions, create drafts, revise your direction and discover new possibilities.</p>
            <p>Its structure should support that evolution. Some parts need to be visible every day. Other details can stay organised until you need them. The aim is not to fill every space, but to give important work a clear place to grow.</p>

            <h3>How BLINKITA approaches this idea</h3>
            <p>BLINKITA brings several complementary spaces into one ecosystem. The Academy is designed for learning. The Method explains the underlying frameworks. The Studio is the place to shape and develop creations. The Library is intended to organise knowledge and resources, while Living Memory and Timeline provide ways to revisit saved material and the path it has taken.</p>
            <p>These spaces have different roles. Their value comes from the relationships between them, not from making every space do the same job. As the ecosystem develops, the goal is to make those relationships increasingly useful and seamless.</p>

            <h3>Start with one meaningful thing</h3>
            <p>You do not need to organise your entire life or plan a huge project before you begin. Choose one idea you care about. Give it a name. Write down why it matters and what a useful first step could look like. A world becomes clearer through thoughtful use, one decision at a time.</p>

            <div className="academy-reflection">
              <span>TAKE A MOMENT TO REFLECT</span>
              <ol>
                <li>What idea, interest or project would benefit from having its own organised space?</li>
                <li>Where are its notes, resources and decisions currently scattered?</li>
                <li>What is one small step that would help you move forward?</li>
              </ol>
            </div>
          </article>
        </details>
      </section>

      <ExpandableSection
        className="academy-principle-disclosure"
        eyebrow="THE BLINKITA PRINCIPLE"
        title="Learn what you are trying to create."
        description="The right tools become part of the journey."
      >
        <p className="academy-principle-copy">
          You do not need to learn every tool first. Begin with the creation
          you want to bring into the world, then learn what helps you make it real.
        </p>
      </ExpandableSection>
    </main>
  );
}
