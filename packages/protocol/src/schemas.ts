import { z } from "zod";
import { PROTOCOL_VERSION } from "./constants";

/* ------------------------------------------------------------------ */
/* Basics                                                             */
/* ------------------------------------------------------------------ */

/** The three sites of this demo. */
export const AgentId = z.enum(["learnsphere", "openlab", "verifylab"]);
export type AgentId = z.infer<typeof AgentId>;

/**
 * A site's id in messages and on its agent card. Any site may take a lab's or an examiner's
 * place, so this is an open name. What proves who is speaking is the key on the card.
 */
export const PeerId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/);
export type PeerId = z.infer<typeof PeerId>;

export const Competency = z.object({
  id: z.string(),
  title: z.string(),
});
export type Competency = z.infer<typeof Competency>;

export const Signature = z.object({
  alg: z.literal("Ed25519"),
  /** keyId must match one of the keys in the signer's agent card. */
  keyId: z.string(),
  /** base64 signature over canonicalJson(payload). */
  value: z.string(),
});
export type Signature = z.infer<typeof Signature>;

/* ------------------------------------------------------------------ */
/* Intent & payload                                                   */
/* ------------------------------------------------------------------ */

export const Intent = z.enum([
  "activity.request", // LearnSphere -> OpenLab: request a learning activity (initial / remedial)
  "practice.submit", // LearnSphere -> OpenLab: submit practice answers, receive practice result
  "assessment.scenarios", // LearnSphere -> VerifyLab: request 1–2 new transfer scenarios
  "assessment.grade", // LearnSphere -> VerifyLab: submit essay answers, receive a signed result
]);
export type Intent = z.infer<typeof Intent>;

// activity.request -------------------------------------------------------
export const ActivityRequest = z.object({
  competency: Competency,
  level: z.enum(["initial", "remedial"]),
  /** Set for remedial: understanding gaps reported by VerifyLab. */
  gaps: z.array(z.string()).default([]),
});
export type ActivityRequest = z.infer<typeof ActivityRequest>;

export const PracticeQuestion = z.object({
  id: z.string(),
  prompt: z.string(),
  choices: z.array(z.string()).optional(), // empty = short answer
});
export type PracticeQuestion = z.infer<typeof PracticeQuestion>;

export const ActivityResponse = z.object({
  activityId: z.string(),
  level: z.enum(["initial", "remedial"]),
  title: z.string(),
  /** Short learning material (simple markdown). */
  material: z.string(),
  simulation: z.object({
    /** URL of the simulation page LearnSphere can embed (iframe). */
    embedUrl: z.string().url(),
    description: z.string(),
    /** What there is to find in the simulation, so the host page can show what is left to try. */
    states: z.array(z.object({ id: z.string(), label: z.string() })).default([]),
  }),
  practice: z.array(PracticeQuestion),
});
export type ActivityResponse = z.infer<typeof ActivityResponse>;

// practice.submit --------------------------------------------------------
/** One thing the student observed in a simulation: the state they set up and what they saw. */
export const SimulationInteraction = z.object({
  state: z.string().min(1).max(40),
  observation: z.string().max(200),
  at: z.string(),
});
export type SimulationInteraction = z.infer<typeof SimulationInteraction>;

export const PracticeSubmit = z.object({
  activityId: z.string(),
  answers: z.array(z.object({ questionId: z.string(), answer: z.string() })),
  interactions: z.array(SimulationInteraction).max(50).default([]),
});
export type PracticeSubmit = z.infer<typeof PracticeSubmit>;

export const PracticeResult = z.object({
  activityId: z.string(),
  correct: z.number().int(),
  total: z.number().int(),
  feedback: z.array(z.object({ questionId: z.string(), correct: z.boolean(), note: z.string() })),
  /** Summary that is SAFE to share with third parties (no answer keys). */
  summary: z.string(),
});
export type PracticeResult = z.infer<typeof PracticeResult>;

// assessment.* -----------------------------------------------------------
/**
 * Activity summary VerifyLab is allowed to see.
 * `.strict()` guarantees no other field (e.g. OpenLab answer keys) can be sent along.
 */
export const ActivitySummary = z
  .object({
    activityId: z.string(),
    level: z.enum(["initial", "remedial"]),
    topicsCovered: z.array(z.string()),
    /** Simulation states the student tried, by id. Not what they answered. */
    statesExplored: z.array(z.string()),
    practiceScore: z.object({ correct: z.number().int(), total: z.number().int() }),
  })
  .strict();
export type ActivitySummary = z.infer<typeof ActivitySummary>;

export const ScenarioRequest = z
  .object({
    competency: Competency,
    activitySummary: ActivitySummary,
    /** Ask for a specimen paper: questions that no real exam uses, for tours with prepared answers. */
    specimen: z.literal(true).optional(),
  })
  .strict();
export type ScenarioRequest = z.infer<typeof ScenarioRequest>;

export const Scenario = z.object({ id: z.string(), context: z.string(), question: z.string() });
export type Scenario = z.infer<typeof Scenario>;

/** The rubric as students may read it before they write. */
export const PublicRubric = z.object({
  criteria: z.array(z.object({ criterion: z.string(), maxPoints: z.number(), levels: z.string() })),
  maxScore: z.number(),
  /** Points needed for "mastered". */
  threshold: z.number(),
});
export type PublicRubric = z.infer<typeof PublicRubric>;

export const ScenarioResponse = z.object({
  assessmentId: z.string(),
  scenarios: z.array(Scenario).min(1).max(2),
  rubricId: z.string(),
  rubric: PublicRubric.optional(),
});
export type ScenarioResponse = z.infer<typeof ScenarioResponse>;

/** Characters per essay: room for a page of text, not for a book that the grader has to pay for. */
export const ESSAY_MAX_LENGTH = 4000;

export const GradeRequest = z
  .object({
    assessmentId: z.string(),
    answers: z.array(z.object({ scenarioId: z.string(), essay: z.string().min(1).max(ESSAY_MAX_LENGTH) })),
  })
  .strict();
export type GradeRequest = z.infer<typeof GradeRequest>;

export const RubricScore = z.object({
  criterion: z.string(),
  maxPoints: z.number(),
  points: z.number(),
  reasoning: z.string(),
});
export type RubricScore = z.infer<typeof RubricScore>;

/** Assessment result. VerifyLab signs this whole object (without `signature`). */
export const AssessmentResult = z.object({
  assessmentId: z.string(),
  competency: Competency,
  status: z.enum(["mastered", "not_mastered"]),
  score: z.number(),
  maxScore: z.number(),
  threshold: z.number(),
  rubricId: z.string(),
  rubric: z.array(RubricScore),
  reasoning: z.string(),
  gaps: z.array(z.string()),
  assessor: z.object({ agentId: PeerId, url: z.string().url() }),
  issuedAt: z.string(),
  /** Grading engine used, e.g. "gemini:gemini-3.8-flash" or "stub-keyword". */
  gradedBy: z.string(),
  /** Set when the exam was a specimen paper. It is part of what is signed, so it can't be removed. */
  specimen: z.literal(true).optional(),
});
export type AssessmentResult = z.infer<typeof AssessmentResult>;

export const SignedAssessmentResult = z.object({
  result: AssessmentResult,
  signature: Signature,
  /** The same result as a W3C Verifiable Credential, for wallets and other verifiers (credential.ts). */
  credential: z.record(z.string(), z.unknown()).optional(),
});
export type SignedAssessmentResult = z.infer<typeof SignedAssessmentResult>;

/** Map of intent -> request & response payload schemas. */
export const IntentSchemas = {
  "activity.request": { request: ActivityRequest, response: ActivityResponse },
  "practice.submit": { request: PracticeSubmit, response: PracticeResult },
  "assessment.scenarios": { request: ScenarioRequest, response: ScenarioResponse },
  "assessment.grade": { request: GradeRequest, response: SignedAssessmentResult },
} as const;

/* ------------------------------------------------------------------ */
/* Envelope                                                           */
/* ------------------------------------------------------------------ */

export const AgentMessage = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  messageId: z.string(),
  from: PeerId,
  to: PeerId,
  intent: Intent,
  /** Human-readable reason for the call — shown in the Agent Activity Trace. */
  reason: z.string(),
  sentAt: z.string(),
  payload: z.unknown(),
});
export type AgentMessage = z.infer<typeof AgentMessage>;

export const AgentReply = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  messageId: z.string(),
  inReplyTo: z.string(),
  from: PeerId,
  status: z.enum(["ok", "error"]),
  sentAt: z.string(),
  payload: z.unknown(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
  /** Provider signature over canonicalJson(payload). */
  signature: Signature.optional(),
});
export type AgentReply = z.infer<typeof AgentReply>;

/* ------------------------------------------------------------------ */
/* Agent card (/.well-known/agent.json)                               */
/* ------------------------------------------------------------------ */

export const AgentCard = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  id: PeerId,
  name: z.string(),
  description: z.string(),
  url: z.string().url(),
  /** Single endpoint that accepts AgentMessage via POST. */
  endpoint: z.string().url(),
  intents: z.array(Intent),
  publicKeys: z.array(
    z.object({ keyId: z.string(), alg: z.literal("Ed25519"), publicKey: z.string() /* SPKI DER base64 */ }),
  ),
  policies: z.array(z.string()).default([]),
});
export type AgentCard = z.infer<typeof AgentCard>;
