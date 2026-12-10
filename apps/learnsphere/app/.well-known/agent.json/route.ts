import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "learnsphere",
    name: "LearnSphere",
    description: "Learning coordinator agent: the only student UI; orchestrates OpenLab & VerifyLab and keeps the Learning Passport.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: [],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["Sends only the competency + an activity summary to the evaluator.", "Verifies signatures before updating the Passport."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
