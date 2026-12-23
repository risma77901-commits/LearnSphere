import { createStore, newId, type ScenarioRequest } from "@learnsphere/protocol";
import { examFor } from "./exams";

export interface AssessmentRecord {
  assessmentId: string;
  request: ScenarioRequest;
  scenarioIds: string[];
}

export const assessments = createStore<AssessmentRecord>("verifylab:assessment");

/** Pick two scenarios at random. A second attempt always includes the core one. A specimen paper has one question. */
export async function generateScenarios(req: ScenarioRequest) {
  const exam = examFor(req.competency.id);
  const second = req.activitySummary.level === "remedial";
  const shuffled = [...exam.scenarios].sort(() => Math.random() - 0.5);
  if (second) shuffled.sort((a, b) => Number(b.core ?? false) - Number(a.core ?? false));
  if (req.specimen && !exam.specimens) throw new Error("VerifyLab has no specimen paper for this competency.");
  const picked = req.specimen ? [exam.specimens![second ? 1 : 0]] : shuffled.slice(0, 2);
  const record: AssessmentRecord = { assessmentId: newId("asm"), request: req, scenarioIds: picked.map((s) => s.id) };
  await assessments.set(record.assessmentId, record);
  return { record, exam, scenarios: picked.map(({ id, context, question }) => ({ id, context, question })) };
}
