import type {
  ActivityResponse,
  AgentId,
  AssessmentResult,
  Competency,
  PracticeResult,
  ScenarioResponse,
  Signature,
} from "@learnsphere/protocol/shared";

/** One row in the Agent Activity Trace. */
export interface TraceEvent {
  id: number;
  at: string;
  kind: "call" | "decision" | "verify";
  from: AgentId;
  to: AgentId;
  intent: string;
  /** Why this step was taken — a sentence for judges/students. */
  reason: string;
  status: "ok" | "error";
  durationMs?: number;
  detail?: string;
  /** Payload that was sent (shows exactly what data was shared). */
  sent?: unknown;
  /** Reply payload from the target agent. */
  received?: unknown;
  /** Key id of the signature on the reply. LearnSphere rejects a reply whose signature doesn't fit. */
  signedBy?: string;
}

export interface Provenance {
  verified: boolean;
  keyId: string;
  /** The key the check used, from VerifyLab's agent card. Sessions from before December 2026 don't have it. */
  publicKey?: string;
  checkedAt: string;
  checks: { name: string; ok: boolean }[];
}

export interface PassportEntry {
  competency: Competency;
  status: "mastered" | "not_mastered" | "in_progress";
  result?: AssessmentResult;
  signature?: Signature;
  /** The same result as a W3C Verifiable Credential. */
  credential?: Record<string, unknown>;
  provenance?: Provenance;
  evidence: { label: string; href: string }[];
  remedialActivityId?: string;
}

export type Stage = "practice" | "assessment" | "done";

export interface LearningSession {
  id: string;
  competency: Competency;
  stage: Stage;
  /** A tour: the agents are real, the exam is VerifyLab's specimen paper and the answers are prepared. */
  tour?: boolean;
  activity: ActivityResponse;
  activityHistory: ActivityResponse[];
  practiceResult?: PracticeResult;
  assessment?: ScenarioResponse;
  attempts: number;
  passport: PassportEntry;
  trace: TraceEvent[];
}
