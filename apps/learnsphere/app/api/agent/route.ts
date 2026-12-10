import { handleAgentRequest } from "@learnsphere/protocol";
import { keys } from "@/lib/config";

/** LearnSphere is the coordinator; it currently accepts no intents from other agents. */
export async function POST(req: Request) {
  return handleAgentRequest(req, "learnsphere", keys(), {});
}
