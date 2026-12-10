import { z } from "zod";
import { PROTOCOL_VERSION } from "./constants";

/* ------------------------------------------------------------------ */
/* Dasar                                                              */
/* ------------------------------------------------------------------ */

export const AgentId = z.enum(["learnsphere", "openlab", "verifylab"]);
export type AgentId = z.infer<typeof AgentId>;

export const Competency = z.object({
  id: z.string(),
  title: z.string(),
});
export type Competency = z.infer<typeof Competency>;

export const Signature = z.object({
  alg: z.literal("Ed25519"),
  /** keyId harus cocok dengan salah satu kunci di agent card penanda tangan. */
  keyId: z.string(),
  /** base64 tanda tangan atas canonicalJson(payload). */
  value: z.string(),
});
export type Signature = z.infer<typeof Signature>;

/* ------------------------------------------------------------------ */
/* Intent & payload                                                   */
/* ------------------------------------------------------------------ */

export const Intent = z.enum([
  "activity.request", // LearnSphere -> OpenLab: minta aktivitas belajar (awal / remedial)
  "practice.submit", // LearnSphere -> OpenLab: kirim jawaban latihan, terima hasil latihan
  "assessment.scenarios", // LearnSphere -> VerifyLab: minta 1–2 skenario transfer baru
  "assessment.grade", // LearnSphere -> VerifyLab: kirim jawaban esai, terima hasil bertanda tangan
]);
export type Intent = z.infer<typeof Intent>;

// activity.request -------------------------------------------------------
export const ActivityRequest = z.object({
  competency: Competency,
  level: z.enum(["initial", "remedial"]),
  /** Diisi saat remedial: celah pemahaman dari hasil VerifyLab. */
  gaps: z.array(z.string()).default([]),
});
export type ActivityRequest = z.infer<typeof ActivityRequest>;

export const PracticeQuestion = z.object({
  id: z.string(),
  prompt: z.string(),
  choices: z.array(z.string()).optional(), // kosong = isian singkat
});
export type PracticeQuestion = z.infer<typeof PracticeQuestion>;

export const ActivityResponse = z.object({
  activityId: z.string(),
  level: z.enum(["initial", "remedial"]),
  title: z.string(),
  /** Materi ringkas (markdown sederhana). */
  material: z.string(),
  simulation: z.object({
    /** URL halaman simulasi yang bisa di-embed (iframe) oleh LearnSphere. */
    embedUrl: z.string().url(),
    description: z.string(),
  }),
  practice: z.array(PracticeQuestion),
});
export type ActivityResponse = z.infer<typeof ActivityResponse>;

// practice.submit --------------------------------------------------------
export const SimulationInteraction = z.object({
  boundary: z.enum(["divergen", "konvergen", "transform"]),
  quakeType: z.string(),
  at: z.string(),
});
export type SimulationInteraction = z.infer<typeof SimulationInteraction>;

export const PracticeSubmit = z.object({
  activityId: z.string(),
  answers: z.array(z.object({ questionId: z.string(), answer: z.string() })),
  interactions: z.array(SimulationInteraction).default([]),
});
export type PracticeSubmit = z.infer<typeof PracticeSubmit>;

export const PracticeResult = z.object({
  activityId: z.string(),
  correct: z.number().int(),
  total: z.number().int(),
  feedback: z.array(z.object({ questionId: z.string(), correct: z.boolean(), note: z.string() })),
  /** Ringkasan yang AMAN dibagikan ke pihak ketiga (tanpa kunci jawaban). */
  summary: z.string(),
});
export type PracticeResult = z.infer<typeof PracticeResult>;

// assessment.* -----------------------------------------------------------
/**
 * Ringkasan aktivitas yang boleh dilihat VerifyLab.
 * `.strict()` memastikan tidak ada field lain (mis. kunci jawaban OpenLab) yang ikut terkirim.
 */
export const ActivitySummary = z
  .object({
    activityId: z.string(),
    level: z.enum(["initial", "remedial"]),
    topicsCovered: z.array(z.string()),
    boundariesExplored: z.array(z.enum(["divergen", "konvergen", "transform"])),
    practiceScore: z.object({ correct: z.number().int(), total: z.number().int() }),
  })
  .strict();
export type ActivitySummary = z.infer<typeof ActivitySummary>;

export const ScenarioRequest = z
  .object({ competency: Competency, activitySummary: ActivitySummary })
  .strict();
export type ScenarioRequest = z.infer<typeof ScenarioRequest>;

export const Scenario = z.object({ id: z.string(), context: z.string(), question: z.string() });
export type Scenario = z.infer<typeof Scenario>;

export const ScenarioResponse = z.object({
  assessmentId: z.string(),
  scenarios: z.array(Scenario).min(1).max(2),
  rubricId: z.string(),
});
export type ScenarioResponse = z.infer<typeof ScenarioResponse>;

export const GradeRequest = z
  .object({
    assessmentId: z.string(),
    answers: z.array(z.object({ scenarioId: z.string(), essay: z.string().min(1) })),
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

/** Hasil asesmen. Seluruh objek ini (tanpa `signature`) yang ditandatangani VerifyLab. */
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
  assessor: z.object({ agentId: z.literal("verifylab"), url: z.string().url() }),
  issuedAt: z.string(),
  /** Mesin penilai yang dipakai, mis. "claude-opus-5-5" atau "stub-keyword". */
  gradedBy: z.string(),
});
export type AssessmentResult = z.infer<typeof AssessmentResult>;

export const SignedAssessmentResult = z.object({
  result: AssessmentResult,
  signature: Signature,
});
export type SignedAssessmentResult = z.infer<typeof SignedAssessmentResult>;

/** Peta intent -> skema payload request & response. */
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
  from: AgentId,
  to: AgentId,
  intent: Intent,
  /** Alasan pemanggilan dalam bahasa manusia — ditampilkan di Agent Activity Trace. */
  reason: z.string(),
  sentAt: z.string(),
  payload: z.unknown(),
});
export type AgentMessage = z.infer<typeof AgentMessage>;

export const AgentReply = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  messageId: z.string(),
  inReplyTo: z.string(),
  from: AgentId,
  status: z.enum(["ok", "error"]),
  sentAt: z.string(),
  payload: z.unknown(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
  /** Tanda tangan penyedia atas canonicalJson(payload). */
  signature: Signature.optional(),
});
export type AgentReply = z.infer<typeof AgentReply>;

/* ------------------------------------------------------------------ */
/* Agent card (/.well-known/agent.json)                               */
/* ------------------------------------------------------------------ */

export const AgentCard = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  id: AgentId,
  name: z.string(),
  description: z.string(),
  url: z.string().url(),
  /** Endpoint tunggal yang menerima AgentMessage via POST. */
  endpoint: z.string().url(),
  intents: z.array(Intent),
  publicKeys: z.array(
    z.object({ keyId: z.string(), alg: z.literal("Ed25519"), publicKey: z.string() /* SPKI DER base64 */ }),
  ),
  policies: z.array(z.string()).default([]),
});
export type AgentCard = z.infer<typeof AgentCard>;
