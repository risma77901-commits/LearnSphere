import { handleAgentRequest } from "@learnsphere/protocol";
import { keys } from "@/lib/config";

/** LearnSphere adalah koordinator; saat ini tidak menerima intent dari agent lain. */
export async function POST(req: Request) {
  return handleAgentRequest(req, "learnsphere", keys(), {});
}
