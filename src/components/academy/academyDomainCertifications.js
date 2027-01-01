// Domain-level capstone blueprints for the nine BLINKITA learning domains.
// These define the intended assessment; submission, review and certificate issuance
// are implemented separately and must not be presented as active until connected.
const sharedAssessmentCriteria = [
  "Understanding: demonstrates accurate understanding of the domain's key concepts.",
  "Integration: connects ideas across relevant lessons and explains relationships clearly.",
  "Application: translates learning into a coherent, realistic project or practice.",
  "Reflection: identifies learning, limitations, uncertainties and next steps.",
  "Responsibility: respects evidence, ethics, consent, cultural context and personal boundaries."
];

const academyDomainCertifications = [
  {
    domainId: "body",
    title: "BODY · Personal Embodied Wellbeing Blueprint",
    purpose: "Demonstrate an informed, realistic approach to body awareness, nourishment, movement, recovery and sustainable everyday wellbeing.",
    task: "Create a personal wellbeing blueprint grounded in learning and observation. Explain your priorities, design a realistic routine, identify what helps or hinders consistency, and show how you will review and adapt it. Do not diagnose conditions or promise medical outcomes.",
    evidence: [
      "A short baseline reflection on current routines, needs and constraints.",
      "A practical plan covering body awareness, nourishment, movement and recovery.",
      "A realistic weekly rhythm with small, measurable actions.",
      "A review method and an adaptation plan.",
      "A reflection on personal boundaries and when qualified health support is appropriate."
    ],
    formats: ["Written portfolio or workbook", "Audio or video presentation with supporting plan", "Visual plan with explanatory notes"],
    criteria: ["Accuracy and appropriate scope", "Fit with personal needs and context", "Feasibility and sustainability", "Reflection and adaptation", "Safety and responsible boundaries"]
  },
  {
    domainId: "mind",
    title: "MIND · Awareness, Identity & Change Project",
    purpose: "Show understanding of attention, beliefs, imagination, habits and identity, and apply that understanding to a carefully chosen personal learning goal.",
    task: "Develop a reflective change project around one pattern, habit or intention. Describe the pattern without self-diagnosis, examine relevant influences, choose a grounded strategy, document what you try and reflect on the outcome. Distinguish subjective experience from verified memory or clinical claims.",
    evidence: [
      "A clear description of the chosen pattern or learning goal.",
      "A map of relevant triggers, beliefs, context or environmental influences.",
      "A practical strategy and a time-bounded experiment.",
      "A brief practice log or other evidence of implementation.",
      "A reflection on results, limitations and a responsible next step."
    ],
    formats: ["Written reflective portfolio", "Audio diary with summary", "Video presentation", "Visual map and practice log"],
    criteria: ["Conceptual understanding", "Quality of observation", "Appropriate strategy and application", "Critical reflection", "Respect for autonomy and scope"]
  },
  {
    domainId: "soul",
    title: "SOUL · Emotional Intelligence & Authentic Living Portfolio",
    purpose: "Demonstrate the ability to recognise emotional patterns, communicate with care, make values-informed choices and maintain healthy relational boundaries.",
    task: "Create a portfolio based on a real or carefully anonymised everyday situation. Explore the emotions, needs, values and relationship dynamics involved; identify possible responses; and explain how you would communicate, set boundaries or repair a relationship where appropriate. Protect the privacy of other people.",
    evidence: [
      "A description of the situation with identifying details removed.",
      "A reflection distinguishing emotions, interpretations, needs and assumptions.",
      "A communication or boundary-setting plan.",
      "An example of a values-aligned response or repair strategy.",
      "A reflection on what remains uncertain and what was learned."
    ],
    formats: ["Written portfolio", "Audio reflection", "Video presentation", "Dialogue or scenario analysis"],
    criteria: ["Emotional understanding", "Perspective-taking without assumptions", "Communication and boundary awareness", "Practical integration", "Privacy and ethical care"]
  },
  {
    domainId: "spirit",
    title: "SPIRIT · Discernment, Meaning & Lived Practice Project",
    purpose: "Show the ability to explore spiritual or philosophical questions with discernment, humility, contextual understanding and responsible practice.",
    task: "Choose a spiritual, philosophical or contemplative theme and develop a small research-and-reflection project. Identify the tradition or context being discussed, compare reliable sources, distinguish documented information from interpretation and personal belief, and describe a respectful way to integrate learning into everyday life.",
    evidence: [
      "A focused question and explanation of why it matters.",
      "A source list with attribution and brief notes on context and reliability.",
      "A clear distinction between documented claims, interpretation and personal experience.",
      "A reflection or practice plan that respects consent, safety and cultural protocols.",
      "A conclusion that acknowledges limits and unanswered questions."
    ],
    formats: ["Research paper or source portfolio", "Recorded presentation", "Audio reflection with source notes", "Visual teaching resource with references"],
    criteria: ["Quality of research and attribution", "Discernment between evidence and belief", "Contextual and cultural respect", "Ethical application", "Humility and critical reflection"]
  },
  {
    domainId: "time",
    title: "TIME · Living Time Observation & Interpretation Project",
    purpose: "Demonstrate understanding of calendar structures, cycles and time-related frameworks, and the ability to distinguish astronomical observation, historical evidence, cultural knowledge and personal interpretation.",
    task: "Create a living-time study using a clearly defined period, calendar question or celestial-cycle topic. Explain the system being studied, document observations or calculations, use appropriately contextualised sources, and reflect on how the framework may support meaningful planning or reflection without presenting interpretation as established astronomy or universal cultural fact.",
    evidence: [
      "A clearly defined research question and time period.",
      "An explanation or visual comparison of the relevant calendar or cycle structure.",
      "A dated observation log, worked example or transparent calculation.",
      "Sources and cultural or historical context, with evidence distinguished from interpretation.",
      "A practical reflection showing how the learning informs observation, planning or daily life."
    ],
    formats: ["Written study or illustrated journal", "Calendar or data visualisation with explanation", "Recorded presentation", "Observation portfolio"],
    criteria: ["Accuracy of structures and calculations", "Quality of observation and sourcing", "Distinction between astronomy, history and interpretation", "Practical integration", "Cultural and intellectual responsibility"]
  },
  {
    domainId: "life",
    title: "LIFE · Meaningful Creation Capstone",
    purpose: "Turn a meaningful idea into a coherent project that responds to a real need, expresses clear values and has a realistic path forward.",
    task: "Develop one project from idea to a reviewable first version. Define who it is for, the need it addresses, its intended value, the format, scope and resources. Create a prototype or draft, gather feedback where possible, revise it and explain the next responsible step.",
    evidence: [
      "An idea statement, audience and purpose.",
      "A creative brief and reasoned format choice.",
      "A manageable plan, priorities and resource outline.",
      "A draft, prototype or tangible first version.",
      "A review, revisions and a realistic next-step plan."
    ],
    formats: ["Project portfolio", "Prototype or demonstration with presentation", "Written or recorded project case study", "Exhibition or live presentation"],
    criteria: ["Clarity of purpose and audience", "Creative coherence", "Feasibility and execution", "Use of feedback and improvement", "Responsible next steps"]
  },
  {
    domainId: "digital",
    title: "DIGITAL · Useful Digital Solution Project",
    purpose: "Demonstrate the ability to design or configure a useful digital solution with attention to user needs, reliability, accessibility, privacy and responsible technology use.",
    task: "Create or document a small digital solution that addresses a defined user need. It may be a prototype, workflow, website, automation, learning resource or other appropriate digital product. Explain how it works, test it with realistic scenarios and identify its limitations.",
    evidence: [
      "A user need, intended audience and clear problem statement.",
      "A workflow, design or technical plan.",
      "A working prototype, demonstration or sufficiently detailed model.",
      "Test cases, feedback or a structured review.",
      "A note on privacy, accessibility, security, rights and known limitations."
    ],
    formats: ["Working prototype or demo", "Screen-recorded walkthrough", "Technical and design portfolio", "Workflow map with test evidence"],
    criteria: ["User and problem understanding", "Functional coherence", "Testing and improvement", "Accessibility and usability", "Privacy, security and responsible use"]
  },
  {
    domainId: "business",
    title: "BUSINESS · Responsible Business Model Capstone",
    purpose: "Demonstrate the ability to shape a viable and responsible business offer, understand its customers and operations, and make decisions using realistic assumptions.",
    task: "Develop a business model for a product, service or initiative. Define the customer and problem, articulate the value proposition, map delivery and operations, estimate costs and revenue using transparent assumptions, and identify ethical, legal and practical responsibilities.",
    evidence: [
      "A defined customer group, need and value proposition.",
      "A business model and customer journey.",
      "An operating plan with roles, resources and delivery steps.",
      "A transparent financial outline with assumptions and risks.",
      "A responsible launch or validation plan with measurable next steps."
    ],
    formats: ["Business plan or model canvas with explanation", "Pitch presentation with supporting notes", "Recorded founder presentation", "Business prototype or pilot report"],
    criteria: ["Customer and value clarity", "Coherence of business model", "Operational and financial realism", "Evidence, validation and risk awareness", "Ethical and legal responsibility"]
  },
  {
    domainId: "circle",
    title: "CIRCLE · Community & Collective Contribution Project",
    purpose: "Show the ability to understand group dynamics and design a voluntary, inclusive and responsible contribution that responds to a community-defined need.",
    task: "Design, facilitate or document a small community or group initiative. Identify whose perspectives matter, agree on purpose and participation, create a practical activity or collaboration, and evaluate what happened without overstating impact or assuming everyone experienced it in the same way.",
    evidence: [
      "A description of the community context and a need identified with participants where possible.",
      "A stakeholder and participation map.",
      "Shared agreements covering consent, accessibility and boundaries.",
      "A plan or record of the activity, collaboration or shared practice.",
      "A reflection using feedback or observable indicators, including limitations and next steps."
    ],
    formats: ["Community project portfolio", "Recorded presentation with consent", "Facilitation plan and reflection", "Group-created resource or documented initiative"],
    criteria: ["Understanding of context and stakeholders", "Inclusion and meaningful participation", "Quality of facilitation or collaboration", "Responsible evaluation of outcomes", "Consent, safeguarding and accountability"]
  }
];

export { sharedAssessmentCriteria };
export default academyDomainCertifications;
