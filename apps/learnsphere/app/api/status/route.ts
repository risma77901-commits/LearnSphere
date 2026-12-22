import { agentStatus } from "@/lib/peers";

export const dynamic = "force-dynamic";

/** Which agents are up, for the page header. */
export async function GET() {
  return Response.json(await agentStatus(), { headers: { "cache-control": "public, max-age=30" } });
}
