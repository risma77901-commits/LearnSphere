import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "learnsphere",
    name: "LearnSphere",
    description: "The tutor that students talk to. Orders lessons from OpenLab and exams from VerifyLab, checks every signature and keeps the Learning Passport.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: [],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["The examiner gets the competency and a short activity summary, never practice answers or a name.", "A reply counts only when its signature fits a key on the sender's agent card."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
