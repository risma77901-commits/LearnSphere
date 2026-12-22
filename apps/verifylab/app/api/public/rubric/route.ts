import { COMPETENCIES, findCompetency } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";
import { examFor, publicRubric } from "@/lib/exams";

/**
 * Public rubric and signing facts for VerifyLab's agent network (site action `get_rubric`).
 * Same-origin only: the action runs on this site's page or in its action-bridge frame.
 */
export function GET(req: Request) {
  const competencies = COMPETENCIES.map((c) => ({ id: c.id, title: c.title }));
  const competency = findCompetency(new URL(req.url).searchParams.get("competencyId") ?? COMPETENCIES[0].id);
  if (!competency) return Response.json({ ok: false, reason: "Unknown competencyId.", competencies }, { status: 404 });
  const exam = examFor(competency.id);
  const rubric = publicRubric(exam);
  const k = keys();
  return Response.json({
    competencies,
    competency: { id: competency.id, title: competency.title },
    rubricId: exam.rubricId,
    criteria: rubric.criteria,
    maxScore: rubric.maxScore,
    masteryThreshold: `${rubric.threshold} of ${rubric.maxScore} points`,
    howGradingWorks:
      "VerifyLab picks 2 transfer scenarios the student has not practised, grades each essay against the rubric with an LLM grader (keyword check as fallback), computes Mastered / Not yet mastered in code from the score and threshold, and signs the whole result with Ed25519.",
    whatVerifyLabSees: "Only the competency and a short activity summary. Never OpenLab's answer keys.",
    signing: { alg: "Ed25519", keyId: k.keyId, publicKey: k.publicKeyB64, agentCard: `${SELF_URL}/.well-known/agent.json`, did: `${SELF_URL}/.well-known/did.json` },
  });
}
