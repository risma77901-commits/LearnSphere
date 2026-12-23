import { createStore, issueCredential, signPayload, type AssessmentResult, type SignedAssessmentResult } from "@learnsphere/protocol";
import { SELF_URL, keys } from "./config";
import { EXAMS, maxScore, threshold } from "./exams";

/** Every signed result VerifyLab has issued, by assessmentId (used by the public verify check). */
const register = createStore<SignedAssessmentResult>("verifylab:issued");

/**
 * Sign a result twice with the same key: over the plain result, which the Learning Passport
 * checks, and as a W3C Verifiable Credential, which other tools can check.
 */
async function sign(result: AssessmentResult): Promise<SignedAssessmentResult> {
  return { result, signature: signPayload(result, keys()), credential: { ...(await issueCredential(result, SELF_URL, keys())) } };
}

const SAMPLE_ID = "asm_sample";

/**
 * A specimen for people who want to try the check without sitting the exam. Really signed, and
 * the result itself says that it is a sample, so it cannot pass for somebody's work.
 */
export function sampleResult(): Promise<SignedAssessmentResult> {
  const exam = EXAMS["geo.plate-quake.01"];
  const marks = [
    { points: 2, reasoning: "You name the right boundary, but not what in the scenario points to it." },
    { points: 2, reasoning: "You say that the earthquakes are deep, but not why." },
    { points: 1, reasoning: "Mostly separate facts. Link them: what does the plate do, and why does that make it break?" },
  ];
  return sign({
    assessmentId: SAMPLE_ID,
    competency: { id: "geo.plate-quake.01", title: "Explain how plate movement relates to earthquake types" },
    status: "not_mastered",
    score: marks.reduce((sum, m) => sum + m.points, 0),
    maxScore: maxScore(exam),
    threshold: threshold(exam),
    rubricId: exam.rubricId,
    rubric: exam.criteria.map((c, i) => ({ criterion: c.criterion, maxPoints: c.maxPoints, ...marks[i] })),
    reasoning: "This is a sample result, signed for demonstration. No student sat this exam.",
    gaps: ["Why a sinking plate can still break hundreds of kilometres down"],
    assessor: { agentId: "verifylab", url: SELF_URL },
    issuedAt: "2026-12-22T09:00:00.000Z",
    gradedBy: "sample",
  });
}

/** One assessment, one result: a retry gets the result already issued, never a second grade. */
export async function issueOnce(assessmentId: string, grade: () => Promise<AssessmentResult>): Promise<SignedAssessmentResult> {
  const already = await register.get(assessmentId);
  if (already) return already;
  const signed = await sign(await grade());
  // Grading takes a while. If the same exam was handed in twice at once, the first result counts.
  const first = await register.get(assessmentId);
  if (first) return first;
  await register.set(assessmentId, signed);
  return signed;
}

export async function findIssued(assessmentId: string): Promise<SignedAssessmentResult | undefined> {
  return assessmentId === SAMPLE_ID ? sampleResult() : ((await register.get(assessmentId)) ?? undefined);
}
