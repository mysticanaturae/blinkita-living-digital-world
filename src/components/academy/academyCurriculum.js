export const academyCurriculum = [
  {
    id: "start-here",
    membershipLevel: "FREE · BASIC",
    membershipLevelId: "free-basic",
    number: "01",
    level: "FOUNDATION PROGRAM",
    title: "START HERE",
    subtitle: "Discover the BLINKITA ecosystem and learn how to find your way through it.",
    outcome: "Understand the purpose of each space and create a clear starting point for your journey.",
    modules: [
      {
        title: "Welcome to BLINKITA",
        outcome: "Explain the idea of a Living Digital World and describe how a connected environment can give projects, knowledge and personal context a coherent place.",
        evidence: "A short explanation of the Living Digital World concept and one example of a project or area of life that could benefit from a connected space.",
        lessons: [
          "What is a Living Digital World?",
          "The idea behind BLINKITA",
          "Your personal space and your creative journey"
        ]
      },
      {
        title: "Explore the Ecosystem",
        outcome: "Distinguish the roles of the main BLINKITA spaces and identify where learning, planning, creation, resources and saved context belong.",
        evidence: "A simple ecosystem map showing the spaces relevant to one personal learning or creation journey and how they relate.",
        lessons: [
          "How the 13 main spaces work together",
          "Academy, Method and Studio: three different roles",
          "Where your projects, knowledge and memories belong"
        ]
      },
      {
        title: "Begin with Intention",
        outcome: "Choose a meaningful learning direction, formulate a useful intention and turn curiosity into a manageable next action.",
        evidence: "A written learning intention with a clear focus, a practical action and a way to notice or review progress.",
        lessons: [
          "Choose a meaningful direction",
          "Create your first learning intention",
          "Turn curiosity into a practical next step"
        ]
      }
    ]
  },
  {
    id: "living-time",
    membershipLevel: "ADVANCED",
    membershipLevelId: "advanced",
    number: "02",
    level: "KNOWLEDGE PROGRAM",
    title: "LIVING TIME FOUNDATIONS",
    subtitle: "Explore time, cycles and the Tzolk'in as a framework for observation and reflection.",
    outcome: "Build a grounded understanding of calendar structure, day signs and the difference between historical knowledge and modern interpretation.",
    modules: [
      {
        title: "Understanding Calendar Time",
        outcome: "Explain what calendars measure and distinguish the structures and purposes of the Tzolk'in, Haab', Long Count and Calendar Round.",
        evidence: "A calendar comparison that identifies each system's structure, cycle or counting purpose without treating them as interchangeable.",
        lessons: [
          "What is a calendar and what does it measure?",
          "Linear time, cycles and recurring patterns",
          "The 260-Day Tzolk'in: Understanding Its Structure",
          "The Haab': understanding the 365-day solar calendar",
          "The Long Count: understanding Maya historical time",
          "The Calendar Round: how Tzolk'in and Haab' work together"
        ]
      },
      {
        title: "Reading the Tzolk'in",
        outcome: "Identify the 13-number and 20-day-name cycles, read a Tzolk'in date and explain how language and community context affect names and interpretation.",
        evidence: "A correctly explained example date, including its number, day sign, sequence context and a note distinguishing structural information from interpretation.",
        lessons: [
          "The relationship between numbers and day signs",
          "The 13 numbers: understanding the number cycle",
          "The 20 Day Signs: Names, Languages and Cultural Context",
          "Reading a Tzolk'in date: number, day sign and calendar sequence",
          "How to approach a day combination with care"
        ]
      },
      {
        title: "Knowledge, Context and Practice",
        outcome: "Evaluate sources and distinguish archaeological and historical evidence, contemporary Maya knowledge, personal testimony and modern interpretation.",
        evidence: "A short source review with attribution, context and a reflection that identifies what is documented, what varies by community and what remains interpretive.",
        lessons: [
          "Maya calendar traditions: history, diversity and living knowledge",
          "The Keepers of Time: the Maya Ajq'ijab' and my initiation as Saq I'x",
          "Historical sources, living traditions and modern systems",
          "Language, community and responsible cultural context",
          "The Maya writing system: understanding hieroglyphs",
          "Maya astronomy: Venus, the Sun and celestial cycles",
          "Maya cosmovision: the Ceiba tree, the three worlds and the living universe",
          "Yok'hah Maya and consciousness: the body and embodied awareness",
          "Using daily reflection with care: calendar knowledge, meaning and personal experience"
        ]
      }
    ]
  },
  {
    id: "idea-to-creation",
    membershipLevel: "PREMIUM",
    membershipLevelId: "premium",
    number: "03",
    level: "PRACTICAL CREATION PROGRAM",
    title: "FROM IDEA TO CREATION",
    subtitle: "Learn how to shape an idea into a project you can develop, refine and share.",
    outcome: "Leave with a clearly described project, an achievable first version and a practical path forward.",
    modules: [
      {
        title: "Find the Core",
        outcome: "Define a meaningful project by explaining the idea, the people it is for, the need or opportunity it addresses and the change it aims to support.",
        evidence: "A concise idea statement, a defined primary audience, a problem or opportunity statement and a completed creative brief.",
        lessons: [
          "Recognise the idea worth developing",
          "Define the problem, audience and purpose",
          "Write a clear creative brief"
        ]
      },
      {
        title: "Give the Idea Structure",
        outcome: "Translate the brief into a manageable plan, choose a format that fits the purpose and define a realistic first version.",
        evidence: "A format decision with reasons, a project breakdown, a prioritised scope and a first-version plan with clear boundaries.",
        lessons: [
          "Choose the right format: book, brand, media or digital product",
          "Break a large project into manageable parts",
          "Plan a realistic first version"
        ]
      },
      {
        title: "Create, Refine and Share",
        outcome: "Produce a first version, review it against the original purpose, improve it using evidence and choose a responsible next step.",
        evidence: "A draft or prototype, documented review and revisions, a release or presentation plan, and a practical next-step decision.",
        lessons: [
          "Build a first draft or prototype",
          "Review, improve and prepare your work",
          "Choose the next step: publish, present or grow"
        ]
      }
    ]
  }
];

export const academyMembershipLevels = [
  {
    id: "free-basic",
    name: "FREE · BASIC",
    promise: "Build a clear foundation and begin learning at your own pace.",
    includes: [
      "Complete START HERE foundation program",
      "Three guided modules on the BLINKITA ecosystem",
      "Core lessons, knowledge checks and personal learning notes",
      "Learning progress overview and a clear next step"
    ],
    status: "FOUNDATION AVAILABLE",
    learningOutcome: "Navigate the BLINKITA ecosystem, understand the role of its main spaces and define a purposeful starting point for your own learning.",
    completionRequirements: ["Complete all 9 mapped START HERE lessons.", "Pass all 3 START HERE module assessments with at least 75%.", "Write a personal learning intention and identify one practical next step."],
    evidence: "Your completed lesson record, three passed module assessments and written learning intention.",
    progression: "Completion establishes the foundation for the ADVANCED learning path."
  },
  {
    id: "advanced",
    name: "ADVANCED",
    promise: "Develop deeper understanding through structured practice.",
    includes: [
      "Everything in FREE · BASIC",
      "Complete LIVING TIME FOUNDATIONS program",
      "Tzolk'in, Haab', Long Count and Calendar Round",
      "Source literacy, cultural context and guided knowledge assessments"
    ],
    status: "LEVEL IN DEVELOPMENT",
    learningOutcome: "Explain the structure of the principal Maya calendar systems and approach day names, historical sources and living traditions with informed care.",
    completionRequirements: ["Complete the FREE · BASIC foundation requirements.", "Complete all 20 mapped LIVING TIME FOUNDATIONS lessons.", "Pass all 3 LIVING TIME FOUNDATIONS module assessments with at least 75%.", "Produce a sourced calendar comparison and a short source-context review."],
    evidence: "A completed learning record, six passed module assessments across BASIC and ADVANCED, plus the two written learning outputs.",
    progression: "Completion establishes the knowledge foundation for PREMIUM practical creation."
  },
  {
    id: "premium",
    name: "PREMIUM",
    promise: "Explore complete learning journeys and develop substantial work.",
    includes: [
      "Everything in FREE · BASIC and ADVANCED",
      "Complete FROM IDEA TO CREATION program",
      "Practical project work, first drafts and prototypes",
      "Creation Portfolio, module assessments and final self-review"
    ],
    status: "PROGRAM EXPANSION IN DEVELOPMENT",
    learningOutcome: "Turn an idea into a defined, structured and reviewed first version, supported by a clear creative brief and evidence of practical work.",
    completionRequirements: ["Complete the FREE · BASIC and ADVANCED requirements.", "Complete all 9 mapped FROM IDEA TO CREATION lessons.", "Pass all 3 FROM IDEA TO CREATION module assessments with at least 75%.", "Pass the final assessment with at least 6 of 8 answers correct.", "Prepare all 7 Creation Portfolio deliverables and rate all 6 criteria at Demonstrated or Thoughtfully Developed."],
    evidence: "A complete 38-lesson learning record, nine passed module assessments, passed final assessment and completed Creation Portfolio self-review.",
    progression: "Completion records a substantial personal learning and creation milestone. It is not an accredited professional qualification."
  },
  {
    id: "vip",
    name: "VIP",
    promise: "Bring your learning into a more personal and supported space.",
    includes: [
      "A personal learning direction based on your goals",
      "Individual mentoring sessions and feedback",
      "Guidance on selected learning or creative projects",
      "Dedicated support, subject to a clearly defined mentoring agreement"
    ],
    status: "PERSONAL SUPPORT MODEL IN DEVELOPMENT",
    learningOutcome: "Apply learning to a personally meaningful goal with individual guidance and feedback.",
    completionRequirements: ["Agree on a personal learning goal and mentoring scope.", "Complete an agreed series of mentoring sessions.", "Submit selected work for feedback and document agreed next steps."],
    evidence: "A mentoring plan, session record and agreed feedback summary. Exact format and availability will be defined before this level opens.",
    progression: "VIP participation will depend on a separately defined mentoring agreement; it will not be an automatic certificate or a substitute for professional licensing."
  },
  {
    id: "pro",
    name: "PRO",
    promise: "Apply your knowledge with professional depth and responsibility.",
    includes: [
      "Advanced professional application of Academy knowledge",
      "Evidence-based portfolio and project case studies",
      "Professional standards, ethics and quality review",
      "A pathway for practitioners, educators and creators"
    ],
    status: "PROFESSIONAL PATHWAY IN DEVELOPMENT",
    learningOutcome: "Demonstrate responsible professional application through documented work, transparent methods and quality review.",
    completionRequirements: ["Meet published entry requirements for the relevant professional pathway.", "Complete the applicable advanced curriculum and applied assignments.", "Submit an evidence-based portfolio or case study.", "Pass a defined quality, ethics and source-integrity review."],
    evidence: "A reviewed portfolio and documented assessment against published professional criteria. The criteria, assessors and any recognition will be defined before enrolment.",
    progression: "PRO is a planned professional-development pathway, not a current accreditation, licence or qualification."
  }
];

export default academyCurriculum;
