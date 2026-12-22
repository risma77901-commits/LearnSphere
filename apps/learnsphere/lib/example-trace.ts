import { COMPETENCIES } from "@learnsphere/protocol/shared";
import type { TraceEvent } from "./types";

/**
 * A shortened session for the home page: a first exam that isn't enough, then a second lesson
 * that nobody had to ask for. Real sessions show the same rows with their own data.
 */
const { id, title } = COMPETENCIES[1];
const competency = { id, title };
const openlab = "openlab-3f9a1c07b2de";
const verifylab = "verifylab-81d4e6a0c95b";
const gap = "Says beetles turn darker because they need to hide";

const rows: Omit<TraceEvent, "id" | "at" | "from" | "status">[] = [
  {
    kind: "call",
    to: "openlab",
    intent: "activity.request",
    reason: "The student picked a lesson. LearnSphere has no material of its own, so it asks the lab.",
    durationMs: 310,
    signedBy: openlab,
    sent: { competency, level: "initial" },
    received: { title: "How a population changes when no beetle does", simulation: { embedUrl: "…/sim/selection" }, practice: "3 questions, without the answers" },
  },
  {
    kind: "call",
    to: "openlab",
    intent: "practice.submit",
    reason: "Only OpenLab has the answer key, so only OpenLab can check the practice.",
    durationMs: 190,
    signedBy: openlab,
    sent: { answers: [{ questionId: "b1", answer: "Each beetle turns darker to hide from the birds" }, "…"], interactions: [{ state: "dark-ground", observation: "After 10 generations the average beetle went from 47% to 88% dark" }] },
    received: { correct: 2, total: 3, feedback: [{ questionId: "b1", correct: false, note: "Every beetle keeps the shade it hatched with. What changes is who is left to have young." }, "…"] },
  },
  {
    kind: "call",
    to: "verifylab",
    intent: "assessment.scenarios",
    reason: "Practice is done. The examiner gets a summary: the topic, what was tried and a score, but no answers and no name.",
    durationMs: 160,
    signedBy: verifylab,
    sent: { competency, activitySummary: { level: "initial", topicsCovered: ["How a population changes when no beetle does"], statesExplored: ["dark-ground"], practiceScore: { correct: 2, total: 3 } } },
    received: { scenarios: ["A patient stops an antibiotic after three days…", "Rock pocket mice live on pale sand and on dark lava…"], rubric: "3 criteria, 12 points, 8 to pass" },
  },
  {
    kind: "call",
    to: "verifylab",
    intent: "assessment.grade",
    reason: "The answers go to the examiner. LearnSphere can't grade them, and couldn't sign a grade if it tried.",
    durationMs: 6400,
    signedBy: verifylab,
    sent: { answers: ["…"] },
    received: { result: { status: "not_mastered", score: 5.5, maxScore: 12, threshold: 8, gaps: [gap] }, signature: { alg: "Ed25519", keyId: verifylab, value: "…" } },
  },
  {
    kind: "verify",
    to: "verifylab",
    intent: "provenance.check",
    reason: "Before anything goes on the Passport: is this result really from VerifyLab, and unchanged?",
    detail: "✓ The key is on VerifyLab's agent card\n✓ The Ed25519 signature fits the result\n✓ The assessor is the VerifyLab we called\n✓ It is the answer to our own request",
  },
  {
    kind: "decision",
    to: "openlab",
    intent: "decide.remedial",
    reason: `5.5 of 12 is not enough yet. LearnSphere orders a second lesson about the gap that VerifyLab found: "${gap}".`,
  },
  {
    kind: "call",
    to: "openlab",
    intent: "activity.request",
    reason: "The lab gets the gap, not the grade.",
    durationMs: 280,
    signedBy: openlab,
    sent: { competency, level: "remedial", gaps: [gap] },
    received: { title: "Second look: needing it does nothing", practice: "2 new questions" },
  },
  {
    kind: "call",
    to: "verifylab",
    intent: "assessment.grade",
    reason: "After more practice and a new pair of questions, the student tries again.",
    durationMs: 5900,
    signedBy: verifylab,
    sent: { answers: ["…"] },
    received: { result: { status: "mastered", score: 10, maxScore: 12, threshold: 8, gaps: [] }, signature: { alg: "Ed25519", keyId: verifylab, value: "…" } },
  },
  {
    kind: "decision",
    to: "learnsphere",
    intent: "passport.update",
    reason: "The signature fits and the score is high enough, so the Passport says Mastered.",
  },
];

export const EXAMPLE_TRACE: TraceEvent[] = rows.map((row, i) => ({ id: i + 1, at: new Date(Date.UTC(2026, 11, 22, 9, i * 2)).toISOString(), from: "learnsphere", status: "ok", ...row }));
