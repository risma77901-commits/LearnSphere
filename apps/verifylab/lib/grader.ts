import type { AssessmentResult, GradeRequest, RubricScore } from "@learnsphere/protocol";
import { assessments } from "./assessments";
import { SELF_URL } from "./config";
import { examFor, findScenario, maxScore, threshold } from "./exams";
import type { GradingJob, LlmGrade } from "./grading-prompt";
import { keywordScore, type ScenarioScore } from "./keyword-grader";
import { providerChain } from "./providers";

/** Total time for all LLM graders, and for one of them. VerifyLab's function limit is 60 s. */
const GRADING_BUDGET_MS = 40_000;
const PROVIDER_TIMEOUT_MS = 25_000;

function withTimeout<T>(work: Promise<T>, ms: number, name: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name} took longer than ${ms} ms`)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
const round1 = (n: number) => Math.round(n * 10) / 10;

export async function grade(req: GradeRequest): Promise<AssessmentResult> {
  const record = await assessments.get(req.assessmentId);
  if (!record) throw new Error(`Unknown assessmentId: ${req.assessmentId}`);
  const { competency } = record.request;
  const exam = examFor(competency.id);

  const job: GradingJob = {
    exam,
    competency: competency.title,
    items: record.scenarioIds.map((id) => {
      const { context, question, reference } = findScenario(exam, id);
      return { scenarioId: id, context, question, reference, essay: req.answers.find((a) => a.scenarioId === id)?.essay ?? "" };
    }),
  };

  let perScenario: ScenarioScore[];
  let gaps: string[];
  let overall: string | undefined;
  let gradedBy: string;

  // Try each LLM provider in turn; if all fail → keywords. A shared time budget keeps the whole
  // grade (and the fallback) inside the serverless time limit, so a hanging provider
  // cannot turn into a timeout for LearnSphere.
  let llm: LlmGrade | undefined;
  let llmName = "";
  const deadline = Date.now() + GRADING_BUDGET_MS;
  for (const p of providerChain()) {
    const left = deadline - Date.now();
    if (left < 3_000) {
      console.warn(`[verifylab] Grading time budget used up; skipping ${p.name}.`);
      break;
    }
    try {
      llm = await withTimeout(p.grade(job), Math.min(left, PROVIDER_TIMEOUT_MS), p.name);
      llmName = `${p.name}:${p.model}`;
      break;
    } catch (e) {
      console.warn(`[verifylab] Grader ${p.name} failed, trying the next one:`, e);
    }
  }

  if (llm) {
    perScenario = job.items.map((it) => {
      const s = llm.scenarios.find((x) => x.scenarioId === it.scenarioId);
      const marks = exam.criteria.map((c) => s?.criteria.find((k) => k.criterionId === c.id));
      return {
        scores: exam.criteria.map((c, i) => clamp(marks[i]?.points ?? 0, c.maxPoints)),
        reasons: marks.map((m) => m?.reasoning ?? "-"),
      };
    });
    gaps = llm.gaps;
    overall = llm.overallReasoning;
    gradedBy = llmName;
  } else {
    const marks = job.items.map((it) => keywordScore(exam, it.scenarioId, it.essay));
    perScenario = marks;
    gaps = [...new Set(marks.flatMap((s) => s.gaps))].slice(0, 4);
    gradedBy = "stub-keyword";
  }

  const n = perScenario.length;
  const rubric: RubricScore[] = exam.criteria.map((c, i) => {
    const avg = perScenario.reduce((a, s) => a + s.scores[i], 0) / n;
    return {
      criterion: c.criterion,
      maxPoints: c.maxPoints,
      points: round1(avg),
      reasoning: perScenario.map((s, j) => (n > 1 ? `Scenario ${j + 1}: ${s.reasons[i]}` : s.reasons[i])).join(" "),
    };
  });
  const score = round1(rubric.reduce((a, r) => a + r.points, 0));
  // Status is decided in code from the rubric threshold, not by the model's opinion.
  const mastered = score >= threshold(exam);

  return {
    assessmentId: req.assessmentId,
    competency,
    status: mastered ? "mastered" : "not_mastered",
    score,
    maxScore: maxScore(exam),
    threshold: threshold(exam),
    rubricId: exam.rubricId,
    rubric,
    reasoning:
      overall ??
      "No AI model was available, so a simple keyword check marked this answer. It looks for the right ideas by their words and cannot judge the explanation. Treat it as practice.",
    gaps: mastered ? [] : gaps,
    assessor: { agentId: "verifylab", url: SELF_URL },
    issuedAt: new Date().toISOString(),
    gradedBy,
    ...(record.request.specimen ? { specimen: true as const } : {}),
  };
}
