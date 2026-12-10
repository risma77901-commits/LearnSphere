import { handleAgentRequest, signPayload } from "@learnsphere/protocol";
import { keys } from "@/lib/config";
import { generateScenarios } from "@/lib/scenarios";
import { grade } from "@/lib/grader";
import { RUBRIC_ID } from "@/lib/rubric";

/**
 * Endpoint agent VerifyLab.
 * Skema ScenarioRequest bersifat strict: hanya kompetensi + ringkasan aktivitas yang diterima,
 * jadi VerifyLab tidak pernah melihat kunci jawaban OpenLab.
 */
/** Penilaian LLM bisa butuh beberapa detik; batas aman untuk Vercel Hobby. */
export const maxDuration = 60;

export async function POST(req: Request) {
  return handleAgentRequest(req, "verifylab", keys(), {
    "assessment.scenarios": async (p) => {
      const { record, scenarios } = await generateScenarios(p);
      return { assessmentId: record.assessmentId, scenarios, rubricId: RUBRIC_ID };
    },
    "assessment.grade": async (p) => {
      const result = await grade(p);
      // Tanda tangan sumber atas hasil itu sendiri, agar bisa diverifikasi ulang kapan pun (Learning Passport).
      return { result, signature: signPayload(result, keys()) };
    },
  });
}
