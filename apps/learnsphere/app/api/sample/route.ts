import { samplePassport } from "@/lib/peers";

export const dynamic = "force-dynamic";

/** A sample passport signed by VerifyLab, for the forging desk on the home page. */
export async function GET() {
  try {
    return Response.json(await samplePassport(), { headers: { "cache-control": "public, max-age=300" } });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
