import { COMPETENCIES } from "@learnsphere/protocol/shared";
import { getSession } from "@/lib/store";
import { OPENLAB_URL, VERIFYLAB_URL } from "@/lib/config";

/**
 * What the LearnSphere assistant may read about the page the student is on (site action
 * `get_learning_state`). Same-origin only. It returns the student's own session in a
 * compact, model-friendly shape, never OpenLab's answer keys (LearnSphere never has them).
 */
export async function GET(req: Request) {
  const sessionId = new URL(req.url).searchParams.get("sessionId");
  const competencies = COMPETENCIES.map((c) => ({ id: c.id, title: c.title, subject: c.subject }));
  const partners = [
    { name: "OpenLab", role: "learning material, simulation and practice checking", link: OPENLAB_URL },
    { name: "VerifyLab", role: "independent assessment and signed results", link: VERIFYLAB_URL },
  ];
  if (!sessionId) return Response.json({ competencies, partners, session: null, note: "No learning session is open on this page." });

  const s = await getSession(sessionId);
  if (!s) return Response.json({ ok: false, reason: "This learning session was not found. Start a new one from the home page." });
  const p = s.passport;
  return Response.json({
    competencies,
    partners,
    session: {
      sessionId: s.id,
      competency: s.competency,
      stage: s.stage,
      tour: s.tour ? "Quick tour: a specimen exam with prepared answers." : undefined,
      attempts: s.attempts,
      activity:
        s.stage === "practice"
          ? {
              from: "OpenLab",
              activityId: s.activity.activityId,
              level: s.activity.level,
              title: s.activity.title,
              material: s.activity.material,
              simulation: s.activity.simulation,
              practiceQuestions: s.activity.practice,
            }
          : undefined,
      practiceResult: s.practiceResult && { correct: s.practiceResult.correct, total: s.practiceResult.total, summary: s.practiceResult.summary },
      assessment: s.assessment && { from: "VerifyLab", assessmentId: s.assessment.assessmentId, rubricId: s.assessment.rubricId, rubric: s.assessment.rubric, scenarios: s.assessment.scenarios },
      passport: {
        status: p.status,
        url: `/passport/${s.id}`,
        result: p.result && {
          assessmentId: p.result.assessmentId,
          status: p.result.status,
          score: `${p.result.score}/${p.result.maxScore}`,
          gaps: p.result.gaps,
          reasoning: p.result.reasoning,
          issuedAt: p.result.issuedAt,
        },
        signature: p.signature && { alg: p.signature.alg, keyId: p.signature.keyId, value: p.signature.value },
        provenanceVerifiedByLearnSphere: p.provenance?.verified,
      },
      recentAgentActivity: s.trace.slice(-6).map((t) => ({ from: t.from, to: t.to, intent: t.intent, status: t.status, reason: t.reason })),
    },
  });
}
