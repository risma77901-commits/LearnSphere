import { getSession } from "@/lib/store";

/**
 * The Passport as a file: VerifyLab's signed result, and the same result as a W3C Verifiable
 * Credential. Anyone with the link may read it, so other sites can check it too.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const passport = (await getSession((await ctx.params).id))?.passport;
  const headers = { "access-control-allow-origin": "*", "cache-control": "no-store" };
  if (!passport?.result) return Response.json({ error: "There is no signed result here yet." }, { status: 404, headers });
  const { result, signature, credential } = passport;
  return new Response(JSON.stringify({ result, signature, credential }, null, 2), { headers: { ...headers, "content-type": "application/json; charset=utf-8" } });
}
