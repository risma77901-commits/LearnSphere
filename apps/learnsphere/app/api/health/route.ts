import { storageBackend } from "@learnsphere/protocol";
import { OPENLAB_URL, SELF_URL, VERIFYLAB_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Quick post-deploy check: URLs, storage, key, and connectivity to the other agents. */
export async function GET() {
  const ping = async (u: string) => {
    try {
      const r = await fetch(new URL("/.well-known/agent.json", u), { cache: "no-store" });
      return r.ok ? "ok" : `HTTP ${r.status}`;
    } catch (e) {
      return String(e);
    }
  };
  return Response.json({
    agent: "learnsphere",
    selfUrl: SELF_URL,
    storage: storageBackend(),
    keyId: keys().keyId,
    openlab: { url: OPENLAB_URL, agentCard: await ping(OPENLAB_URL) },
    verifylab: { url: VERIFYLAB_URL, agentCard: await ping(VERIFYLAB_URL) },
  });
}
