import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "verifylab",
    name: "VerifyLab",
    description: "Independent examiner: sets questions the student has not practised, grades the answers against a public rubric and signs the result.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: ["assessment.scenarios", "assessment.grade"],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: [
      "Accepts only the competency + an activity summary; never receives the content provider's answer keys.",
      "Every assessment result is signed with Ed25519.",
    ],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
