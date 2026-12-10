import {
  fetchAgentCard,
  findCompetency,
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

/** Panggil agent lain + catat ke trace (berhasil maupun gagal). */
async function call<I extends Intent>(
  s: LearningSession,
  to: AgentId,
  intent: I,
  reason: string,
  payload: Parameters<typeof sendAgentMessage<I>>[0]["payload"],
) {
  const base = to === "openlab" ? OPENLAB_URL : VERIFYLAB_URL;
  try {
    const card = await fetchAgentCard(base);
    const res = await sendAgentMessage({ endpoint: card.endpoint, from: "learnsphere", to, intent, reason, payload });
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
      signedBy: res.signature?.keyId,
    });
    return res;
  } catch (e) {
    addTrace(s, { kind: "call", from: "learnsphere", to, intent, reason, status: "error", detail: String(e), sent: payload });
    throw e;
  }
}

export async function startSession(competencyId: string): Promise<LearningSession> {
  const c = findCompetency(competencyId);
  if (!c) throw new Error("Kompetensi tidak dikenal");
  const competency = { id: c.id, title: c.title };
  const s = {
    id: newId("ses"),
    competency,
    stage: "practice",
    attempts: 0,
    activityHistory: [],
    passport: { competency, status: "in_progress", evidence: [] },
    trace: [],
  } as unknown as LearningSession;

  const { payload } = await call(s, "openlab", "activity.request", "Siswa memilih kompetensi; butuh materi + simulasi dari penyedia.", {
    competency,
    level: "initial",
  });
  s.activity = payload;
  s.activityHistory.push(payload);
  await saveSession(s);
  return s;
}

/** Jalankan langkah orkestrasi lalu simpan sesi (termasuk trace error bila gagal). */
export async function withSave(s: LearningSession, step: () => Promise<void>) {
  try {
    await step();
  } finally {
    await saveSession(s);
  }
}

export async function submitPractice(s: LearningSession, sub: Omit<PracticeSubmit, "activityId">) {
  const { payload: result } = await call(s, "openlab", "practice.submit", "Siswa selesai latihan; minta OpenLab menilai latihan dengan kuncinya sendiri.", {
    ...sub,
    activityId: s.activity.activityId,
  });
  s.practiceResult = result;
  s.passport.evidence.push({ label: `Hasil latihan ${result.correct}/${result.total} (${s.activity.level})`, href: `/learn/${s.id}#practice` });

  // Hanya ringkasan yang dikirim ke VerifyLab — tanpa kunci jawaban / feedback OpenLab.
  const activitySummary: ActivitySummary = {
    activityId: s.activity.activityId,
    level: s.activity.level,
    topicsCovered: [s.activity.title],
    boundariesExplored: [...new Set(sub.interactions?.map((i) => i.boundary) ?? [])],
    practiceScore: { correct: result.correct, total: result.total },
  };
  const { payload: sc } = await call(s, "verifylab", "assessment.scenarios", "Latihan selesai; minta evaluator independen membuat skenario transfer baru.", {
    competency: s.competency,
    activitySummary,
  });
  s.assessment = sc;
  s.stage = "assessment";
}

/** Cek asal-usul hasil: kunci dari agent card VerifyLab, keyId cocok, tanda tangan valid, asesor sesuai. */
async function checkProvenance(signed: SignedAssessmentResult, assessmentId: string): Promise<Provenance> {
  const card = await fetchAgentCard(VERIFYLAB_URL);
  const key = card.publicKeys.find((k) => k.keyId === signed.signature.keyId);
  const checks = [
    { name: "keyId terdaftar di agent card VerifyLab", ok: !!key },
    { name: "Tanda tangan Ed25519 valid", ok: !!key && verifyPayload(signed.result, signed.signature, key.publicKey) },
    { name: "Asesor = VerifyLab yang dipanggil", ok: signed.result.assessor.agentId === card.id && signed.result.assessor.url === card.url },
    { name: "assessmentId sesuai permintaan", ok: signed.result.assessmentId === assessmentId },
  ];
  return { verified: checks.every((c) => c.ok), keyId: signed.signature.keyId, checkedAt: new Date().toISOString(), checks };
}

export async function submitEssays(s: LearningSession, answers: { scenarioId: string; essay: string }[]) {
  if (!s.assessment) throw new Error("Belum ada asesmen");
  const assessmentId = s.assessment.assessmentId;
  const { payload: signed } = await call(s, "verifylab", "assessment.grade", "Siswa mengirim esai; minta penilaian rubrik + hasil bertanda tangan.", {
    assessmentId,
    answers,
  });

  const provenance = await checkProvenance(signed, assessmentId);
  addTrace(s, {
    kind: "verify",
    from: "learnsphere",
    to: "verifylab",
    intent: "provenance.check",
    reason: "Sebelum memperbarui Passport, pastikan hasil benar-benar dari VerifyLab dan tidak diubah.",
    status: provenance.verified ? "ok" : "error",
    detail: provenance.checks.map((c) => `${c.ok ? "✓" : "✗"} ${c.name}`).join("\n"),
  });
  if (!provenance.verified) throw new Error("Hasil asesmen gagal verifikasi asal-usul; Passport tidak diubah.");

  s.attempts += 1;
  s.passport = {
    ...s.passport,
    status: signed.result.status,
    result: signed.result,
    signature: signed.signature,
    provenance,
    evidence: [...s.passport.evidence, { label: `Asesmen ${assessmentId} (${signed.result.score}/${signed.result.maxScore})`, href: `/passport/${s.id}` }],
  };

  if (signed.result.status === "mastered") {
    s.stage = "done";
    addTrace(s, { kind: "decision", from: "learnsphere", to: "learnsphere", intent: "passport.update", reason: "VerifyLab menyatakan tuntas → Passport: Mastered.", status: "ok" });
    return;
  }

  // Keputusan otonom: belum tuntas → langsung minta remedial ke OpenLab, tanpa menunggu siswa/guru.
  addTrace(s, {
    kind: "decision",
    from: "learnsphere",
    to: "openlab",
    intent: "decide.remedial",
    reason: `Belum tuntas (${signed.result.score}/${signed.result.maxScore}). LearnSphere memutuskan otomatis meminta remedial berdasarkan celah: ${signed.result.gaps.join("; ")}`,
    status: "ok",
  });
  const { payload: remedial } = await call(s, "openlab", "activity.request", "Remedial otomatis untuk menutup celah yang ditemukan VerifyLab.", {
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
