import { PracticeSubmit } from "@learnsphere/protocol";
import { submitPractice, withSave } from "@/lib/orchestrator";
import { getSession } from "@/lib/store";

/** Penilaian LLM bisa butuh beberapa detik; batas aman untuk Vercel Hobby. */
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession((await ctx.params).id);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  const body = PracticeSubmit.omit({ activityId: true }).parse(await req.json());
  try {
    await withSave(s, () => submitPractice(s, body));
    return Response.json(s);
  } catch (e) {
    return Response.json({ error: String(e), session: s }, { status: 502 });
  }
}
