import { handleAgentRequest } from "@learnsphere/protocol";
import { keys } from "@/lib/config";
import { createActivity, gradePractice } from "@/lib/content";

/** Endpoint agent OpenLab: menerima AgentMessage (lihat packages/protocol). */
export async function POST(req: Request) {
  return handleAgentRequest(req, "openlab", keys(), {
    "activity.request": (p) => createActivity(p),
    "practice.submit": (p) => gradePractice(p),
  });
}
