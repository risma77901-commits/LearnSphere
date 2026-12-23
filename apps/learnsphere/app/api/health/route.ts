import { fetchAgentCard, inWords, storageBackend } from "@learnsphere/protocol";
import { OPENLAB_URL, SELF_URL, VERIFYLAB_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Quick post-deploy check: URLs, storage, key, and whether the other agents answer in our protocol version. */
export async function GET() {
  const ping = (url: string) => fetchAgentCard(url).then(() => "ok", inWords);
  return Response.json({
    agent: "learnsphere",
    selfUrl: SELF_URL,
    storage: storageBackend(),
    keyId: keys().keyId,
    openlab: { url: OPENLAB_URL, agentCard: await ping(OPENLAB_URL) },
    verifylab: { url: VERIFYLAB_URL, agentCard: await ping(VERIFYLAB_URL) },
  });
}
