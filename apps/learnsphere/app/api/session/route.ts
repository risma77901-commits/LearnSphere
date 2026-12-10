import { startSession } from "@/lib/orchestrator";

export async function POST(req: Request) {
  const { competencyId } = (await req.json()) as { competencyId: string };
  try {
    const s = await startSession(competencyId);
    return Response.json({ id: s.id });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
