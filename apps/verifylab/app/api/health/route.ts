import { storageBackend } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";
import { providerChain } from "@/lib/providers";

export const dynamic = "force-dynamic";

export function GET() {
  const chain = providerChain().map((p) => `${p.name}:${p.model}`);
  return Response.json({
    agent: "verifylab",
    selfUrl: SELF_URL,
    storage: storageBackend(),
    keyId: keys().keyId,
    graders: [...chain, "stub-keyword (fallback)"],
  });
}
