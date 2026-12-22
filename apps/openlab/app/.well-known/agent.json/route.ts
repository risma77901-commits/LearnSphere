import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "openlab",
    name: "OpenLab",
    description: "Lessons with a simulation and practice questions: plates and earthquakes, natural selection, samples and claims.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: ["activity.request", "practice.submit"],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["Practice answer keys are never shared with other agents. Students get an explanation after they answer."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
