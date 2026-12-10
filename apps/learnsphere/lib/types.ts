import type {
  ActivityResponse,
  AgentId,
  AssessmentResult,
  Competency,
  PracticeResult,
  Scenario,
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
  /** Signature on the reply, if any. */
  signedBy?: string;
}

export interface Provenance {
  verified: boolean;
  keyId: string;
  checkedAt: string;
  checks: { name: string; ok: boolean }[];
}

export interface PassportEntry {
  competency: Competency;
  status: "mastered" | "not_mastered" | "in_progress";
  result?: AssessmentResult;
  signature?: Signature;
  provenance?: Provenance;
  evidence: { label: string; href: string }[];
  remedialActivityId?: string;
}

export type Stage = "practice" | "assessment" | "done";

export interface LearningSession {
  id: string;
  competency: Competency;
  stage: Stage;
  activity: ActivityResponse;
  activityHistory: ActivityResponse[];
  practiceResult?: PracticeResult;
  assessment?: { assessmentId: string; scenarios: Scenario[]; rubricId: string };
  attempts: number;
  passport: PassportEntry;
  trace: TraceEvent[];
}
