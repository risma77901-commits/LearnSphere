import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "openlab",
    name: "OpenLab",
    description: "Agent penyedia materi, simulasi batas lempeng, dan latihan.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: ["activity.request", "practice.submit"],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["Kunci jawaban latihan tidak pernah dibagikan ke agent lain."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
