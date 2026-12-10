import { PROTOCOL_VERSION, type AgentCard } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const k = keys();
  const card: AgentCard = {
    protocol: PROTOCOL_VERSION,
    id: "learnsphere",
    name: "LearnSphere",
    description: "Agent koordinator belajar: satu-satunya UI siswa, mengorkestrasi OpenLab & VerifyLab, menyimpan Learning Passport.",
    url: SELF_URL,
    endpoint: `${SELF_URL}/api/agent`,
    intents: [],
    publicKeys: [{ keyId: k.keyId, alg: "Ed25519", publicKey: k.publicKeyB64 }],
    policies: ["Hanya mengirim kompetensi + ringkasan aktivitas ke evaluator.", "Memverifikasi tanda tangan sebelum memperbarui Passport."],
  };
  return Response.json(card, { headers: { "access-control-allow-origin": "*" } });
}
