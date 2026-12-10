import { getSession } from "@/lib/store";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession((await ctx.params).id);
  return s ? Response.json(s) : Response.json({ error: "not_found" }, { status: 404 });
}
