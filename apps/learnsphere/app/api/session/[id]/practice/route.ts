import { PracticeSubmit, inWords } from "@learnsphere/protocol";
import { submitPractice, withSave } from "@/lib/orchestrator";
import { getSession } from "@/lib/store";

/** LLM grading can take several seconds; safe limit for Vercel Hobby. */
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession((await ctx.params).id);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  // A second click, a stale tab or the assistant must not re-run a finished step.
  if (s.stage !== "practice") {
    return Response.json({ error: `This session is at the ${s.stage} stage, so practice cannot be submitted now.`, session: s }, { status: 409 });
  }
  const body = PracticeSubmit.omit({ activityId: true }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: `Bad practice submission: ${inWords(body.error)}`, session: s }, { status: 400 });
  try {
    await withSave(s, () => submitPractice(s, body.data));
    return Response.json(s);
  } catch (e) {
    return Response.json({ error: inWords(e), session: s }, { status: 502 });
  }
}
