import { calculateTzolkin } from "../tzolkin/TzolkinCalculator.js";
import { StudioProjects } from "../studio/StudioProjects.js";

export const TONE_GUIDANCE = {
  1: { label: "Initiate", focus: "Begin something meaningful. Choose a clear first step and give a new idea its first form.", stages: ["idea"], actions: ["start", "begin", "outline", "draft", "explore"] },
  2: { label: "Examine", focus: "Look at two sides, clarify a choice and identify what needs balancing before moving forward.", stages: ["idea", "structure"], actions: ["review", "compare", "decide", "clarify"] },
  3: { label: "Activate", focus: "Create movement. Test, communicate, experiment or take the next practical action.", stages: ["structure", "create"], actions: ["create", "test", "record", "write", "build"] },
  4: { label: "Establish", focus: "Give the work a stable structure. Organize its parts, framework and foundations.", stages: ["structure"], actions: ["structure", "organize", "plan", "outline"] },
  5: { label: "Empower", focus: "Gather resources, strengthen the work and use what is already available.", stages: ["create", "refine"], actions: ["resource", "strengthen", "develop", "prepare"] },
  6: { label: "Organize", focus: "Find a sustainable rhythm. Bring materials, tasks and priorities into a workable order.", stages: ["structure", "create", "refine"], actions: ["organize", "schedule", "coordinate"] },
  7: { label: "Reflect", focus: "Pause, observe the whole and listen for what deserves attention before the next move.", stages: ["idea", "create", "refine"], actions: ["reflect", "review", "observe", "reconsider"] },
  8: { label: "Align", focus: "Check integrity and coherence. Refine the details so the work matches its purpose.", stages: ["refine"], actions: ["align", "edit", "refine", "proofread"] },
  9: { label: "Focus", focus: "Give sustained attention to the essential task and move an important piece toward completion.", stages: ["create", "refine", "publish"], actions: ["focus", "finish", "complete", "prepare"] },
  10: { label: "Manifest", focus: "Bring the work into visible form. Publish, present, share or make the result tangible.", stages: ["publish", "grow"], actions: ["publish", "present", "launch", "share"] },
  11: { label: "Release", focus: "Let go of what no longer belongs. Remove excess, close loops and release an outdated direction.", stages: ["refine", "publish", "grow"], actions: ["release", "remove", "close", "simplify"] },
  12: { label: "Integrate", focus: "Connect the parts, gather what has been learned and bring the work into a coherent whole.", stages: ["refine", "publish"], actions: ["integrate", "connect", "combine", "consolidate"] },
  13: { label: "Complete", focus: "Complete a cycle. Finish, deliver, archive or consciously close a chapter before beginning another.", stages: ["publish", "grow", "refine"], actions: ["complete", "deliver", "archive", "close", "finish"] }
};

function localCalendarDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return new Date(`${year}-${month}-${day}T12:00:00.000Z`);
}

function projectText(project) {
  return [project.title, project.brief, project.type, project.stage, project.nextStep]
    .filter(Boolean).join(" ").toLowerCase();
}

function daysSince(value, now) {
  if (!value) return 30;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? Math.max(0, (now - timestamp) / 86400000) : 30;
}

function scoreProject(project, tone, now) {
  const guidance = TONE_GUIDANCE[tone.number];
  const stage = String(project.stage || "idea").toLowerCase();
  const text = projectText(project);
  let score = guidance.stages.includes(stage) ? 5 : 0;
  const matchingWords = guidance.actions.filter(word => text.includes(word));
  score += Math.min(3, matchingWords.length);
  const age = daysSince(project.updatedAt || project.createdAt, now);
  score += Math.min(3, Math.floor(age / 7));
  if (project.status === "blocked" || project.blocked === true) score += 2;
  if (project.dueDate) { const dueInDays = (new Date(project.dueDate).getTime() - now) / 86400000; if (Number.isFinite(dueInDays) && dueInDays >= -1 && dueInDays <= 3) score += 3; }
  if (project.status === "completed" || project.status === "archived" || stage === "complete") score -= 8;
  return { score, reason: matchingWords.length
    ? `Its current notes and stage connect with today's ${guidance.label.toLowerCase()} energy.`
    : guidance.stages.includes(stage)
      ? `Its ${stage} stage is a natural match for today's ${guidance.label.toLowerCase()} focus.`
      : `It has been quiet for a while and may benefit from a fresh look.` };
}

export function buildDailyAttention({ date = new Date(), projects = StudioProjects.list(), limit = 3 } = {}) {
  const tzolkin = calculateTzolkin(localCalendarDate(date));
  const tone = tzolkin.tone;
  const guidance = TONE_GUIDANCE[tone.number];
  const now = date.getTime();
  const candidates = (Array.isArray(projects) ? projects : [])
    .filter(project => project && project.id && !["completed", "archived"].includes(String(project.status || "").toLowerCase()))
    .map(project => ({ project, ...scoreProject(project, tone, now) }))
    .sort((a, b) => b.score - a.score || daysSince(b.project.updatedAt || b.project.createdAt, now) - daysSince(a.project.updatedAt || a.project.createdAt, now))
    .slice(0, Math.max(1, Math.min(3, limit)))
    .map(({ project, reason, score }) => ({ project, reason, score }));
  return {
    date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    kin: tzolkin.kin,
    signature: tzolkin.signature,
    toneNumber: tone.number,
    toneName: tone.name,
    toneMeaning: tone.meaning,
    sign: tzolkin.sign,
    guidance,
    recommendations: candidates
  };
}
