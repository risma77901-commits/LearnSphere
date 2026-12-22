import { credentialContext } from "@learnsphere/protocol";
import { SELF_URL } from "@/lib/config";

export const dynamic = "force-dynamic";

/** The JSON-LD terms used in VerifyLab's credentials. */
export function GET() {
  return Response.json(credentialContext(SELF_URL), { headers: { "access-control-allow-origin": "*", "content-type": "application/ld+json" } });
}
