import { CRITERIA, RUBRIC_ID, THRESHOLD } from "@/lib/rubric";
import { SELF_URL, keys } from "@/lib/config";

/**
 * Public rubric and signing facts for VerifyLab's agent network (site action `get_rubric`).
 * Same-origin only: the action runs on this site's page or in its action-bridge frame.
 */
export function GET() {
  const k = keys();
  return Response.json({
    rubricId: RUBRIC_ID,
    criteria: CRITERIA,
    maxScore: CRITERIA.reduce((n, c) => n + c.maxPoints, 0),
    masteryThreshold: `${Math.round(THRESHOLD * 100)}% of the maximum score`,
    howGradingWorks:
      "VerifyLab writes 1-2 new transfer scenarios the student has not practised, grades each essay against the rubric with an LLM grader (keyword stub as fallback), computes Mastered / Not yet mastered in code from the score and threshold, and signs the whole result with Ed25519.",
    whatVerifyLabSees: "Only the competency and a short activity summary. Never OpenLab's answer keys.",
    signing: { alg: "Ed25519", keyId: k.keyId, publicKey: k.publicKeyB64, agentCard: `${SELF_URL}/.well-known/agent.json` },
  });
}
