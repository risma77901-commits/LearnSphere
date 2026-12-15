import type { ActivityRequest, ActivityResponse, PracticeSubmit, PracticeResult } from "@learnsphere/protocol";
import { createStore, newId } from "@learnsphere/protocol";
import { SELF_URL } from "./config";

/**
 * ANSWER KEYS — exist only on the OpenLab server.
 * Never sent to LearnSphere or VerifyLab.
 */
const ANSWER_KEYS: Record<string, { answer: string; note: string }> = {
  q1: { answer: "convergent", note: "Subduction happens at convergent boundaries: an oceanic plate sinks beneath another plate." },
  q2: { answer: "shallow", note: "Divergent boundaries produce shallow earthquakes because the crust is thin and magma rises." },
  q3: { answer: "transform", note: "The San Andreas Fault is a transform boundary: the plates slide past each other horizontally." },
  r1: { answer: "deep", note: "In subduction zones, earthquakes range from shallow to deep (the Wadati–Benioff zone) along the sinking plate." },
  r2: { answer: "convergent", note: "Trench + volcanoes + deep earthquakes = the signature of a convergent (subduction) boundary." },
};

// Published activities (Upstash Redis when online, memory when local).
const activities = createStore<ActivityResponse>("openlab:activity");

const MATERIAL_INITIAL = `## Plate movement & earthquake types
- **Divergent** (plates move apart): thin crust, rising magma → **shallow** earthquakes, usually small to moderate.
- **Convergent** (plates move together): where subduction occurs, earthquakes range from **shallow to deep** (down to ~700 km) along the sinking plate. Can cause large earthquakes and tsunamis.
- **Transform** (plates slide past each other): **shallow** earthquakes that can be strong because friction stress builds up.

Try the simulation: move the slider to change the plate motion and watch the earthquake depth.`;

const MATERIAL_REMEDIAL = `## Focus: where earthquake depth comes from
Earthquake depth depends on **where rock breaks**. In a subduction zone the plate sinks deep into the mantle,
so brittle rock exists down to hundreds of km → deep earthquakes. At divergent and transform boundaries the brittle part is only the upper crust → shallow earthquakes.`;

/** The public part of an activity: material, simulation and practice questions. Never the answer keys. */
export function buildActivityContent(level: ActivityRequest["level"], gaps: string[] = []): Omit<ActivityResponse, "activityId"> {
  const remedial = level === "remedial";
  return {
    level,
    title: remedial ? "Remedial: earthquake depth & subduction" : "Exploring plate boundaries",
    material: remedial
      ? `${MATERIAL_REMEDIAL}\n\n**Gaps to close:**\n${gaps.map((g) => `- ${g}`).join("\n") || "- (none specified)"}`
      : MATERIAL_INITIAL,
    simulation: {
      embedUrl: `${SELF_URL}/sim`,
      description: "Move the plate-motion slider; the simulation shows the boundary type and the kind of earthquake.",
    },
    practice: remedial
      ? [
          { id: "r1", prompt: "Earthquakes in a subduction zone can reach…", choices: ["shallow depths only", "deep"] },
          { id: "r2", prompt: "An ocean trench + volcanoes + deep earthquakes are the signature of a… boundary", choices: ["divergent", "convergent", "transform"] },
        ]
      : [
          { id: "q1", prompt: "Subduction happens at a… plate boundary", choices: ["divergent", "convergent", "transform"] },
          { id: "q2", prompt: "Earthquakes at a mid-ocean ridge (divergent) are usually…", choices: ["shallow", "deep"] },
          { id: "q3", prompt: "The San Andreas Fault is a… boundary", choices: ["divergent", "convergent", "transform"] },
        ],
  };
}

export async function createActivity(req: ActivityRequest): Promise<ActivityResponse> {
  const activity: ActivityResponse = {
    activityId: newId("act"),
    ...buildActivityContent(req.level, req.gaps),
  };
  await activities.set(activity.activityId, activity);
  return activity;
}

export async function gradePractice(sub: PracticeSubmit): Promise<PracticeResult> {
  const activity = await activities.get(sub.activityId);
  if (!activity) throw new Error(`Unknown activityId: ${sub.activityId}`);
  const feedback = activity.practice.map((q) => {
    const given = sub.answers.find((a) => a.questionId === q.id)?.answer ?? "";
    const key = ANSWER_KEYS[q.id];
    const correct = given.toLowerCase() === key.answer;
    return { questionId: q.id, correct, note: key.note };
  });
  const correct = feedback.filter((f) => f.correct).length;
  const explored = [...new Set(sub.interactions.map((i) => i.boundary))];
  return {
    activityId: sub.activityId,
    correct,
    total: feedback.length,
    feedback,
    summary: `Practice ${correct}/${feedback.length} correct. Boundaries explored in the simulation: ${explored.join(", ") || "none yet"}.`,
  };
}
