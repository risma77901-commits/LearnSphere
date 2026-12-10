import type { Scenario, ScenarioRequest } from "@learnsphere/protocol";
import { createStore, newId } from "@learnsphere/protocol";

/**
 * VerifyLab's own bank of transfer scenarios (new contexts, not used by OpenLab).
 * `expect` is VerifyLab's internal grading reference — never shared.
 */
export const SCENARIO_BANK: (Scenario & { expect: { boundary: string; depth: "shallow" | "deep" } })[] = [
  {
    id: "s-japan",
    context: "In eastern Japan, seismographs record earthquakes 10 km deep near the trench, getting deeper towards the west, down to about 600 km.",
    question: "Explain the type of plate boundary there and why the earthquakes get deeper towards the west.",
    expect: { boundary: "convergent", depth: "deep" },
  },
  {
    id: "s-iceland",
    context: "Iceland has frequent small, very shallow earthquakes, together with long fissure eruptions.",
    question: "Explain the type of plate boundary in Iceland and how it relates to the character of its earthquakes.",
    expect: { boundary: "divergent", depth: "shallow" },
  },
  {
    id: "s-turkey",
    context: "The North Anatolian Fault in Turkey produces repeated strong earthquakes with shallow foci, with no ocean trench or volcanoes.",
    question: "Explain the type of plate boundary and why its earthquakes are shallow yet can be destructive.",
    expect: { boundary: "transform", depth: "shallow" },
  },
];

export interface AssessmentRecord {
  assessmentId: string;
  request: ScenarioRequest;
  scenarioIds: string[];
}

export const assessments = createStore<AssessmentRecord>("verifylab:assessment");

/** Pick 1–2 scenarios. Remedial always includes the subduction scenario. */
export async function generateScenarios(req: ScenarioRequest) {
  const shuffled = [...SCENARIO_BANK].sort(() => Math.random() - 0.5);
  let picked = shuffled.slice(0, 2);
  if (req.activitySummary.level === "remedial" && !picked.some((s) => s.expect.boundary === "convergent")) {
    picked = [SCENARIO_BANK[0], picked[0]];
  }
  const record: AssessmentRecord = { assessmentId: newId("asm"), request: req, scenarioIds: picked.map((s) => s.id) };
  await assessments.set(record.assessmentId, record);
  return { record, scenarios: picked.map(({ expect: _e, ...s }) => s) };
}
