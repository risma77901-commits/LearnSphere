import type { AssessmentResult, GradeRequest, RubricScore } from "@learnsphere/protocol";
import { assessments, SCENARIO_BANK } from "./scenarios";
import { CRITERIA, RUBRIC_ID, THRESHOLD } from "./rubric";
import { SELF_URL } from "./config";
import type { EssayToGrade, LlmGrade } from "./grading-prompt";
import { providerChain } from "./providers";

/** Per-scenario score: [boundary, quake, reasoning] + reasoning per criterion. */
interface ScenarioScore {
  scores: number[];
  reasons: string[];
}

/**
 * FALLBACK keyword grader: used when no LLM is configured or all LLM calls fail,
 * so the demo always works without any API key.
 */
function stubScore(essay: string, expect: { boundary: string; depth: string }): ScenarioScore & { gaps: string[] } {
  const t = essay.toLowerCase();
  const gaps: string[] = [];

  const boundaryOk = t.includes(expect.boundary) || (expect.boundary === "convergent" && /subduct|sinks|sinking/.test(t));
  const boundary = boundaryOk ? 4 : /convergent|divergent|transform/.test(t) ? 1 : 0;
  if (!boundaryOk) gaps.push(`Does not yet identify the ${expect.boundary} boundary correctly`);

  const depthOk = t.includes(expect.depth);
  const quake = depthOk ? (/depth|focus|foci|km/.test(t) ? 4 : 3) : /earthquake|quake/.test(t) ? 1 : 0;
  if (!depthOk) gaps.push(`Does not yet explain why earthquakes at a ${expect.boundary} boundary are ${expect.depth}`);

  const causal = (t.match(/because|so that|therefore|causes|caused|leads to|as a result|which means/g) ?? []).length;
  const reasoning = Math.round(Math.min(4, causal * 1.5 + (t.length > 200 ? 1 : 0)));
  if (reasoning < 2) gaps.push("Cause-and-effect reasoning is not yet explicit");

  const reasons = [
    boundaryOk ? "Boundary type identified." : "Boundary type not yet correct.",
    depthOk ? "Earthquake character stated." : "Earthquake character not yet explained.",
    reasoning >= 2 ? "Shows cause-and-effect reasoning." : "Cause and effect not yet explicit.",
  ];
  return { scores: [boundary, quake, reasoning], reasons, gaps };
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
const round1 = (n: number) => Math.round(n * 10) / 10;

export async function grade(req: GradeRequest): Promise<AssessmentResult> {
  const record = await assessments.get(req.assessmentId);
  if (!record) throw new Error(`Unknown assessmentId: ${req.assessmentId}`);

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

  // Try each LLM provider in turn; if all fail → stub.
  let llm: LlmGrade | undefined;
  let llmName = "";
  for (const p of providerChain()) {
    try {
      llm = await p.grade(items);
      llmName = `${p.name}:${p.model}`;
      break;
    } catch (e) {
      console.warn(`[verifylab] Grader ${p.name} failed, trying the next one:`, e);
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
      reasoning: perScenario.map((s, j) => (n > 1 ? `Scenario ${j + 1}: ${s.reasons[i]}` : s.reasons[i])).join(" "),
    };
  });
  const score = round1(rubric.reduce((a, r) => a + r.points, 0));
  const maxScore = CRITERIA.reduce((a, c) => a + c.maxPoints, 0);
  // Status is decided in code from the rubric threshold, not by the model's opinion.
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
        ? "The student transfers plate-boundary concepts to new contexts and explains earthquake depth causally."
        : "The student does not yet consistently link plate boundary type to earthquake depth in new contexts."),
    gaps: mastered ? [] : gaps,
    assessor: { agentId: "verifylab", url: SELF_URL },
    issuedAt: new Date().toISOString(),
    gradedBy,
  };
}
