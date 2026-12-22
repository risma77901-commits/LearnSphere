import { findScenario, type Exam } from "./exams";

export interface ScenarioScore {
  scores: number[];
  reasons: string[];
}

/**
 * FALLBACK grader: used when no LLM is configured or all LLM calls fail, so the demo always
 * works without any API key. It only looks for words, so results say "stub-keyword" and the
 * Passport shows that no AI model read the answer.
 */
export function keywordScore(exam: Exam, scenarioId: string, essay: string): ScenarioScore & { gaps: string[] } {
  const text = essay.toLowerCase();
  const scenario = findScenario(exam, scenarioId);
  // "Not a divergent boundary" is fine, "divergent" on its own is not.
  const claims = text.replace(/\b(not|isn't|no|never|rather than|instead of|didn't|did not|don't|do not|without)\b[^.,;]{0,40}/g, " ");
  const wrong = scenario.wrong?.test(claims) ?? false;
  const scores = exam.criteria.map((c, i) => {
    const wanted = scenario.keywords[c.id];
    const found = wanted.filter((w) => w.test(text)).length;
    const points = Math.round((c.maxPoints * found) / wanted.length);
    return wrong && i === 0 ? Math.min(points, 1) : wrong || text.length < 80 ? Math.min(points, 2) : points;
  });
  const full = (i: number) => scores[i] === exam.criteria[i].maxPoints;
  return {
    scores,
    reasons: exam.criteria.map((_, i) => (full(i) ? "The words we look for are there." : scores[i] ? "Part of it is there." : "We found nothing on this yet.")),
    gaps: exam.criteria.flatMap((c, i) => (full(i) ? [] : [`${c.criterion}: ${scores[i] ? "only partly" : "not yet"} (question "${scenario.question}")`])),
  };
}

