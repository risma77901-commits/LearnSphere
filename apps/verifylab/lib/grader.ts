import type { AssessmentResult, GradeRequest, RubricScore } from "@learnsphere/protocol";
import { assessments, SCENARIO_BANK } from "./scenarios";
import { CRITERIA, RUBRIC_ID, THRESHOLD } from "./rubric";
import { SELF_URL } from "./config";
import type { EssayToGrade, LlmGrade } from "./grading-prompt";
import { providerChain } from "./providers";

/** Skor per skenario: [boundary, quake, reasoning] + alasan per kriteria. */
interface ScenarioScore {
  scores: number[];
  reasons: string[];
}

/**
 * Penilai CADANGAN berbasis kata kunci: dipakai bila Claude tidak aktif atau gagal,
 * agar demo tetap berjalan tanpa API key.
 */
function stubScore(essay: string, expect: { boundary: string; depth: string }): ScenarioScore & { gaps: string[] } {
  const t = essay.toLowerCase();
  const gaps: string[] = [];

  const boundaryOk = t.includes(expect.boundary) || (expect.boundary === "konvergen" && /subduksi|menunjam/.test(t));
  const boundary = boundaryOk ? 4 : /konvergen|divergen|transform/.test(t) ? 1 : 0;
  if (!boundaryOk) gaps.push(`Belum tepat mengidentifikasi batas ${expect.boundary}`);

  const depthOk = t.includes(expect.depth);
  const quake = depthOk ? (/kedalaman|fokus|km/.test(t) ? 4 : 3) : /gempa/.test(t) ? 1 : 0;
  if (!depthOk) gaps.push(`Belum menjelaskan mengapa gempa di batas ${expect.boundary} bersifat ${expect.depth}`);

  const causal = (t.match(/karena|sehingga|akibat|menyebabkan|maka/g) ?? []).length;
  const reasoning = Math.round(Math.min(4, causal * 1.5 + (t.length > 200 ? 1 : 0)));
  if (reasoning < 2) gaps.push("Penalaran sebab-akibat masih kurang eksplisit");

  const reasons = [
    boundaryOk ? "Jenis batas teridentifikasi." : "Jenis batas belum tepat.",
    depthOk ? "Karakter gempa disebutkan." : "Karakter gempa belum dijelaskan.",
    reasoning >= 2 ? "Ada penalaran sebab-akibat." : "Sebab-akibat belum eksplisit.",
  ];
  return { scores: [boundary, quake, reasoning], reasons, gaps };
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
const round1 = (n: number) => Math.round(n * 10) / 10;

export async function grade(req: GradeRequest): Promise<AssessmentResult> {
  const record = await assessments.get(req.assessmentId);
  if (!record) throw new Error(`assessmentId tidak dikenal: ${req.assessmentId}`);

  const items: EssayToGrade[] = record.scenarioIds.map((sid) => {
    const sc = SCENARIO_BANK.find((s) => s.id === sid)!;
    return {
      scenarioId: sid,
      context: sc.context,
      question: sc.question,
      expect: sc.expect,
      essay: req.answers.find((a) => a.scenarioId === sid)?.essay ?? "",
    };
  });

  let perScenario: ScenarioScore[];
  let gaps: string[];
  let overall: string | undefined;
  let gradedBy: string;

  // Coba penyedia LLM satu per satu; bila semua gagal → stub.
  let llm: LlmGrade | undefined;
  let llmName = "";
  for (const p of providerChain()) {
    try {
      llm = await p.grade(items);
      llmName = `${p.name}:${p.model}`;
      break;
    } catch (e) {
      console.warn(`[verifylab] Penilai ${p.name} gagal, mencoba berikutnya:`, e);
    }
  }

  if (llm) {
    perScenario = items.map((it) => {
      const s = llm.scenarios.find((x) => x.scenarioId === it.scenarioId);
      return {
        scores: CRITERIA.map((c) => clamp(s?.criteria.find((k) => k.criterionId === c.id)?.points ?? 0, c.maxPoints)),
        reasons: CRITERIA.map((c) => s?.criteria.find((k) => k.criterionId === c.id)?.reasoning ?? "-"),
      };
    });
    gaps = llm.gaps;
    overall = llm.overallReasoning;
    gradedBy = llmName;
  } else {
    const stub = items.map((it) => stubScore(it.essay, it.expect));
    perScenario = stub;
    gaps = [...new Set(stub.flatMap((s) => s.gaps))];
    gradedBy = "stub-keyword";
  }

  const n = perScenario.length;
  const rubric: RubricScore[] = CRITERIA.map((c, i) => {
    const avg = perScenario.reduce((a, s) => a + s.scores[i], 0) / n;
    return {
      criterion: c.criterion,
      maxPoints: c.maxPoints,
      points: round1(avg),
      reasoning: perScenario.map((s, j) => (n > 1 ? `Skenario ${j + 1}: ${s.reasons[i]}` : s.reasons[i])).join(" "),
    };
  });
  const score = round1(rubric.reduce((a, r) => a + r.points, 0));
  const maxScore = CRITERIA.reduce((a, c) => a + c.maxPoints, 0);
  // Status ditentukan oleh ambang rubrik di kode, bukan oleh opini model.
  const mastered = score >= maxScore * THRESHOLD;

  return {
    assessmentId: req.assessmentId,
    competency: record.request.competency,
    status: mastered ? "mastered" : "not_mastered",
    score,
    maxScore,
    threshold: round1(maxScore * THRESHOLD),
    rubricId: RUBRIC_ID,
    rubric,
    reasoning:
      overall ??
      (mastered
        ? "Siswa mampu mentransfer konsep batas lempeng ke konteks baru dan menjelaskan kedalaman gempa secara kausal."
        : "Siswa belum konsisten menghubungkan jenis batas lempeng dengan kedalaman gempa pada konteks baru."),
    gaps: mastered ? [] : gaps,
    assessor: { agentId: "verifylab", url: SELF_URL },
    issuedAt: new Date().toISOString(),
    gradedBy,
  };
}
