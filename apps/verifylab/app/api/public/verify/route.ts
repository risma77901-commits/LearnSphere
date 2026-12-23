import type { AssessmentCredential } from "@learnsphere/protocol";
import { findIssued } from "@/lib/issued";

/**
 * Confirms that VerifyLab issued a result (site action `verify_assessment`).
 * The caller must already hold the signature, so this never reveals a stranger's result:
 * an unknown id or a wrong signature gets the same "not issued" answer.
 * Same-origin only: the action runs on this site's page or in its action-bridge frame.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const assessmentId = (q.get("assessmentId") ?? "").trim();
  const signature = (q.get("signature") ?? "").trim();
  if (!assessmentId || !signature) {
    return Response.json({ ok: false, reason: "Give both the assessmentId and the signature value from the Learning Passport." });
  }
  const signed = await findIssued(assessmentId);
  // A Verifiable Credential carries a proofValue instead of the plain signature. Either will do.
  const proof = (signed?.credential as AssessmentCredential | undefined)?.proof?.proofValue;
  if (!signed || (signature !== signed.signature.value && signature !== proof)) {
    return Response.json({
      ok: true,
      issuedByVerifyLab: false,
      explanation: "VerifyLab has no result with this assessmentId and signature. It was not issued here, or it was changed.",
    });
  }
  const r = signed.result;
  return Response.json({
    ok: true,
    issuedByVerifyLab: true,
    keyId: signed.signature.keyId,
    assessmentId: r.assessmentId,
    competency: r.competency.title,
    status: r.status,
    score: `${r.score}/${r.maxScore}`,
    issuedAt: r.issuedAt,
    gradedBy: r.gradedBy,
  });
}
