import { handleAgentRequest, signPayload } from "@learnsphere/protocol";
import { issued } from "@/lib/issued";
import { keys } from "@/lib/config";
import { generateScenarios } from "@/lib/scenarios";
import { grade } from "@/lib/grader";
import { RUBRIC_ID } from "@/lib/rubric";

/**
 * VerifyLab agent endpoint.
 * ScenarioRequest is strict: only the competency + activity summary are accepted,
 * so VerifyLab never sees OpenLab's answer keys.
 */
/** LLM grading can take several seconds; safe limit for Vercel Hobby. */
export const maxDuration = 60;

export async function POST(req: Request) {
  return handleAgentRequest(req, "verifylab", keys(), {
    "assessment.scenarios": async (p) => {
      const { record, scenarios } = await generateScenarios(p);
      return { assessmentId: record.assessmentId, scenarios, rubricId: RUBRIC_ID };
    },
    "assessment.grade": async (p) => {
      // One assessment, one result: a retry gets the result already issued instead of a
      // second grade that would replace it (and make the first signature "not issued").
      const already = await issued.get(p.assessmentId);
      if (already) return already;
      const result = await grade(p);
      // Source signature over the result itself, so it can be re-verified at any time (Learning Passport).
      const signed = { result, signature: signPayload(result, keys()) };
      // Keep a register of issued results, so anyone holding one can ask VerifyLab to confirm it.
      await issued.set(result.assessmentId, signed);
      return signed;
    },
  });
}
