import type {
  ActivityResponse,
  AgentId,
  AssessmentResult,
  Competency,
  PracticeResult,
  Scenario,
  Signature,
} from "@learnsphere/protocol/shared";

/** Satu baris di Agent Activity Trace. */
export interface TraceEvent {
  id: number;
  at: string;
  kind: "call" | "decision" | "verify";
  from: AgentId;
  to: AgentId;
  intent: string;
  /** Mengapa langkah ini diambil — kalimat untuk juri/siswa. */
  reason: string;
  status: "ok" | "error";
  durationMs?: number;
  detail?: string;
  /** Payload yang dikirim (untuk menunjukkan data apa saja yang dibagikan). */
  sent?: unknown;
  /** Payload balasan dari agent tujuan. */
  received?: unknown;
  /** Tanda tangan pada balasan, jika ada. */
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
