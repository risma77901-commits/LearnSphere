import { handleAgentRequest } from "@learnsphere/protocol";
import { generateScenarios } from "@/lib/assessments";
import { keys } from "@/lib/config";
import { publicRubric } from "@/lib/exams";
import { grade } from "@/lib/grader";
import { issueOnce } from "@/lib/issued";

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
      const { record, exam, scenarios } = await generateScenarios(p);
      return { assessmentId: record.assessmentId, scenarios, rubricId: exam.rubricId, rubric: publicRubric(exam) };
    },
    "assessment.grade": (p) => issueOnce(p.assessmentId, () => grade(p)),
  });
}
