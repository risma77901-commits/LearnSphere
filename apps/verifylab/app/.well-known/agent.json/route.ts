import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "verifylab",
    name: "VerifyLab",
    description: "Agent evaluator independen: membuat skenario transfer baru dan menilai esai dengan rubrik.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: ["assessment.scenarios", "assessment.grade"],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: [
      "Hanya menerima kompetensi + ringkasan aktivitas; tidak menerima kunci jawaban penyedia materi.",
      "Setiap hasil asesmen ditandatangani Ed25519.",
    ],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
