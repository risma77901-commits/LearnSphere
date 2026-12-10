import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "openlab",
    name: "OpenLab",
    description: "Provides learning material, a plate-boundary simulation, and practice questions.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: ["activity.request", "practice.submit"],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["Practice answer keys are never shared with other agents."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
