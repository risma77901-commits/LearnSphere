import { GradeRequest, inWords } from "@learnsphere/protocol";
import { submitEssays, withSave } from "@/lib/orchestrator";
import { getSession } from "@/lib/store";

/** LLM grading can take several seconds; safe limit for Vercel Hobby. */
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession((await ctx.params).id);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  // Without this, essays sent again after "Mastered" would be re-graded and could overwrite the Passport.
  if (s.stage !== "assessment" || !s.assessment) {
    return Response.json({ error: `This session is at the ${s.stage} stage, so essays cannot be submitted now.`, session: s }, { status: 409 });
  }
  const body = GradeRequest.pick({ answers: true }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: `Bad essay submission: ${inWords(body.error)}`, session: s }, { status: 400 });
  try {
    await withSave(s, () => submitEssays(s, body.data.answers));
    return Response.json(s);
  } catch (e) {
    return Response.json({ error: inWords(e), session: s }, { status: 502 });
  }
}
