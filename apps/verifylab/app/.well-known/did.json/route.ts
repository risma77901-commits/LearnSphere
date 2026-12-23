import { didDocument, rawPublicKey } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

/** did:web document: how credential tools that don't know LearnSphere find VerifyLab's key. */
export function GET() {
  const k = keys();
  return Response.json(didDocument(SELF_URL, k.keyId, rawPublicKey(k)), { headers: { "access-control-allow-origin": "*" } });
}
