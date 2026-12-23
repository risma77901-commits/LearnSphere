import {
  fetchAgentCard,
  findCompetency,
  inWords,
  keyFor,
  newId,
  sendAgentMessage,
  verifyPayload,
  type ActivitySummary,
  type AgentId,
  type Intent,
  type PracticeSubmit,
  type SignedAssessmentResult,
} from "@learnsphere/protocol";
import { OPENLAB_URL, VERIFYLAB_URL } from "./config";
import { addTrace, saveSession } from "./store";
import type { LearningSession, Provenance } from "./types";

/**
 * Call another agent + record it in the trace (success or failure).
 * A reply only counts when its signature fits a key on the agent's own card.
 */
async function call<I extends Intent>(
  s: LearningSession,
  to: AgentId,
  intent: I,
  reason: string,
  payload: Parameters<typeof sendAgentMessage<I>>[0]["payload"],
) {
  const partner = to === "openlab" ? { name: "OpenLab", url: OPENLAB_URL } : { name: "VerifyLab", url: VERIFYLAB_URL };
  try {
    const card = await fetchAgentCard(partner.url);
    const res = await sendAgentMessage({ endpoint: card.endpoint, from: "learnsphere", to: card.id, intent, reason, payload });
    const key = res.signature && keyFor(card, res.signature);
    if (!key || !verifyPayload(res.reply.payload, res.signature!, key)) throw new Error(`The reply from ${card.name} is not signed with its published key.`);
    addTrace(s, {
      kind: "call",
      from: "learnsphere",
      to,
      intent,
      reason,
      status: "ok",
      durationMs: res.durationMs,
      sent: res.message.payload,
      received: res.payload,
      signedBy: res.signature!.keyId,
    });
    return res;
  } catch (e) {
    addTrace(s, { kind: "call", from: "learnsphere", to, intent, reason, status: "error", detail: inWords(e), sent: payload });
    throw new Error(`${partner.name} didn’t give an answer we can use. Please try again in a minute. (${inWords(e)})`, { cause: e });
  }
}

export async function startSession(competencyId: string, tour = false): Promise<LearningSession> {
  const c = findCompetency(competencyId);
  if (!c) throw new Error("Unknown competency");
  const competency = { id: c.id, title: c.title };
  const s = {
    id: newId("ses"),
    competency,
    stage: "practice",
    ...(tour ? { tour } : {}),
    attempts: 0,
    activityHistory: [],
    passport: { competency, status: "in_progress", evidence: [] },
    trace: [],
  } as unknown as LearningSession;

  const { payload } = await call(s, "openlab", "activity.request", "Student picked a competency; needs material + a simulation from the content provider.", {
    competency,
    level: "initial",
  });
  s.activity = payload;
  s.activityHistory.push(payload);
  await saveSession(s);
  return s;
}

/** Run an orchestration step, then save the session (including the error trace on failure). */
export async function withSave(s: LearningSession, step: () => Promise<void>) {
  try {
    await step();
  } finally {
    await saveSession(s);
  }
}

export async function submitPractice(s: LearningSession, sub: Omit<PracticeSubmit, "activityId">) {
  const { payload: result } = await call(s, "openlab", "practice.submit", "Student finished practice; ask OpenLab to check it with its own answer keys.", {
    ...sub,
    activityId: s.activity.activityId,
  });
  s.practiceResult = result;
  s.passport.evidence.push({ label: `Practice result ${result.correct}/${result.total} (${s.activity.level})`, href: `/learn/${s.id}#practice` });

  // Only a summary goes to VerifyLab — no OpenLab answer keys or feedback. The interactions come
  // from the browser, so keep only states that OpenLab's simulation really has.
  const states = s.activity.simulation.states ?? [];
  const activitySummary: ActivitySummary = {
    activityId: s.activity.activityId,
    level: s.activity.level,
    topicsCovered: [s.activity.title],
    statesExplored: states.map((state) => state.id).filter((id) => sub.interactions?.some((i) => i.state === id)),
    practiceScore: { correct: result.correct, total: result.total },
  };
  const { payload: sc } = await call(s, "verifylab", "assessment.scenarios", "Practice done; ask the independent evaluator for new transfer scenarios.", {
    competency: s.competency,
    activitySummary,
    ...(s.tour ? { specimen: true as const } : {}),
  });
  s.assessment = sc;
  s.stage = "assessment";
}

/** Check result provenance: key from VerifyLab's agent card, matching keyId, valid signature, expected assessor. */
async function checkProvenance(signed: SignedAssessmentResult, assessmentId: string): Promise<Provenance> {
  const card = await fetchAgentCard(VERIFYLAB_URL);
  const publicKey = keyFor(card, signed.signature);
  const checks = [
    { name: "The key is on VerifyLab’s agent card", ok: !!publicKey },
    { name: "The Ed25519 signature fits the result", ok: !!publicKey && verifyPayload(signed.result, signed.signature, publicKey) },
    { name: "The assessor is the VerifyLab we called", ok: signed.result.assessor.agentId === card.id && signed.result.assessor.url === card.url },
    { name: "It is the answer to our own request", ok: signed.result.assessmentId === assessmentId },
  ];
  return { verified: checks.every((c) => c.ok), keyId: signed.signature.keyId, publicKey, checkedAt: new Date().toISOString(), checks };
}

export async function submitEssays(s: LearningSession, answers: { scenarioId: string; essay: string }[]) {
  if (!s.assessment) throw new Error("No assessment yet");
  const assessmentId = s.assessment.assessmentId;
  const { payload: signed } = await call(s, "verifylab", "assessment.grade", "Student submitted essays; request rubric grading + a signed result.", {
    assessmentId,
    answers,
  });

  const provenance = await checkProvenance(signed, assessmentId);
  addTrace(s, {
    kind: "verify",
    from: "learnsphere",
    to: "verifylab",
    intent: "provenance.check",
    reason: "Before updating the Passport, make sure the result really comes from VerifyLab and was not altered.",
    status: provenance.verified ? "ok" : "error",
    detail: provenance.checks.map((c) => `${c.ok ? "✓" : "✗"} ${c.name}`).join("\n"),
  });
  if (!provenance.verified) throw new Error("Assessment result failed provenance verification; Passport not updated.");

  s.attempts += 1;
  s.passport = {
    ...s.passport,
    status: signed.result.status,
    result: signed.result,
    signature: signed.signature,
    credential: signed.credential,
    provenance,
    evidence: [...s.passport.evidence, { label: `Assessment ${assessmentId} (${signed.result.score}/${signed.result.maxScore})`, href: `/passport/${s.id}` }],
  };

  if (signed.result.status === "mastered") {
    s.stage = "done";
    addTrace(s, { kind: "decision", from: "learnsphere", to: "learnsphere", intent: "passport.update", reason: "VerifyLab reports mastery → Passport: Mastered.", status: "ok" });
    return;
  }

  // Autonomous decision: not mastered → request remedial from OpenLab right away, without waiting for student/teacher.
  addTrace(s, {
    kind: "decision",
    from: "learnsphere",
    to: "openlab",
    intent: "decide.remedial",
    reason: `Not mastered yet (${signed.result.score}/${signed.result.maxScore}). LearnSphere automatically requests remedial work targeting these gaps: ${signed.result.gaps.join("; ")}`,
    status: "ok",
  });
  const { payload: remedial } = await call(s, "openlab", "activity.request", "Automatic remedial to close the gaps VerifyLab found.", {
    competency: s.competency,
    level: "remedial",
    gaps: signed.result.gaps,
  });
  s.activity = remedial;
  s.activityHistory.push(remedial);
  s.passport.remedialActivityId = remedial.activityId;
  s.practiceResult = undefined;
  s.assessment = undefined;
  s.stage = "practice";
}
