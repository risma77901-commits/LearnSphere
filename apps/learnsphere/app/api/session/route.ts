import { startSession } from "@/lib/orchestrator";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { competencyId?: unknown; tour?: unknown } | null;
  if (typeof body?.competencyId !== "string") return Response.json({ error: "Send {competencyId}." }, { status: 400 });
  try {
    const s = await startSession(body.competencyId, body.tour === true);
    return Response.json({ id: s.id });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
