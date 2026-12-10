import type { Scenario, ScenarioRequest } from "@learnsphere/protocol";
import { createStore, newId } from "@learnsphere/protocol";

/**
 * Bank skenario transfer milik VerifyLab sendiri (konteks baru, tidak dipakai OpenLab).
 * `expect` adalah acuan penilaian internal VerifyLab — tidak dibagikan.
 */
export const SCENARIO_BANK: (Scenario & { expect: { boundary: string; depth: "dangkal" | "dalam" } })[] = [
  {
    id: "s-jepang",
    context: "Di Jepang timur, seismograf mencatat gempa di kedalaman 10 km dekat palung, makin ke barat makin dalam hingga ±600 km.",
    question: "Jelaskan jenis batas lempeng di sana dan mengapa kedalaman gempanya bertambah ke arah barat.",
    expect: { boundary: "konvergen", depth: "dalam" },
  },
  {
    id: "s-islandia",
    context: "Islandia sering mengalami gempa kecil yang sangat dangkal, disertai letusan gunung api fisura yang memanjang.",
    question: "Jelaskan jenis batas lempeng di Islandia dan hubungannya dengan karakter gempanya.",
    expect: { boundary: "divergen", depth: "dangkal" },
  },
  {
    id: "s-turki",
    context: "Sesar Anatolia Utara di Turki memicu gempa kuat berulang dengan fokus dangkal, tanpa palung laut atau gunung api.",
    question: "Jelaskan jenis batas lempeng ini dan mengapa gempanya dangkal tetapi bisa merusak.",
    expect: { boundary: "transform", depth: "dangkal" },
  },
];

export interface AssessmentRecord {
  assessmentId: string;
  request: ScenarioRequest;
  scenarioIds: string[];
}

export const assessments = createStore<AssessmentRecord>("verifylab:assessment");

/** Pilih 1–2 skenario. Remedial selalu memuat skenario subduksi. */
export async function generateScenarios(req: ScenarioRequest) {
  const shuffled = [...SCENARIO_BANK].sort(() => Math.random() - 0.5);
  let picked = shuffled.slice(0, 2);
  if (req.activitySummary.level === "remedial" && !picked.some((s) => s.expect.boundary === "konvergen")) {
    picked = [SCENARIO_BANK[0], picked[0]];
  }
  const record: AssessmentRecord = { assessmentId: newId("asm"), request: req, scenarioIds: picked.map((s) => s.id) };
  await assessments.set(record.assessmentId, record);
  return { record, scenarios: picked.map(({ expect: _e, ...s }) => s) };
}
