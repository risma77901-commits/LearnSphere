import { createStore, findCompetency, newId, type ActivityRequest, type ActivityResponse, type CompetencyId, type PracticeResult, type PracticeSubmit } from "@learnsphere/protocol";
import { SELF_URL } from "./config";
import { LESSONS } from "./lessons";

// Published activities (Upstash Redis when online, memory when local).
const activities = createStore<ActivityResponse & { competencyId: CompetencyId }>("openlab:activity");

function requireCompetency(id: string) {
  const competency = findCompetency(id);
  if (!competency) throw new Error(`OpenLab has no lesson for "${id}"`);
  return competency;
}

/** The public part of an activity: material, simulation and practice questions. Never the answer keys. */
export function buildActivityContent(competencyId: string, level: ActivityRequest["level"], gaps: string[] = []): Omit<ActivityResponse, "activityId"> {
  const { id, picture } = requireCompetency(competencyId);
  const lesson = LESSONS[id];
  const { title, material, questions } = lesson[level];
  return {
    level,
    title,
    material: gaps.length ? `${material}\n\n**What the examiner missed in your answer:**\n${gaps.map((g) => `- ${g}`).join("\n")}` : material,
    simulation: { embedUrl: `${SELF_URL}/sim/${picture}`, ...lesson.simulation },
    practice: questions.map(({ id, prompt, choices }) => ({ id, prompt, choices })),
  };
}

export async function createActivity(req: ActivityRequest): Promise<ActivityResponse> {
  const competencyId = requireCompetency(req.competency.id).id;
  const activity: ActivityResponse = { activityId: newId("act"), ...buildActivityContent(competencyId, req.level, req.gaps) };
  await activities.set(activity.activityId, { ...activity, competencyId });
  return activity;
}

export async function gradePractice(sub: PracticeSubmit): Promise<PracticeResult> {
  const activity = await activities.get(sub.activityId);
  if (!activity) throw new Error(`Unknown activityId: ${sub.activityId}`);
  // Activities stored before OpenLab had more than one lesson carry no competencyId.
  const lesson = LESSONS[activity.competencyId ?? "geo.plate-quake.01"];
  const feedback = lesson[activity.level].questions.map((q) => {
    const given = sub.answers.find((a) => a.questionId === q.id)?.answer ?? "";
    return { questionId: q.id, correct: given.trim().toLowerCase() === q.answer.toLowerCase(), note: q.note };
  });
  const correct = feedback.filter((f) => f.correct).length;
  const tried = lesson.simulation.states.filter((s) => sub.interactions.some((i) => i.state === s.id)).map((s) => s.label);
  return {
    activityId: sub.activityId,
    correct,
    total: feedback.length,
    feedback,
    summary: `Practice ${correct}/${feedback.length} correct. Tried in the simulation: ${tried.join(", ") || "nothing yet"}.`,
  };
}
