import { COMPETENCIES } from "@learnsphere/protocol";
import { buildActivityContent } from "@/lib/content";

/**
 * Public, read-only learning material for OpenLab's agent network (site action
 * `get_learning_material`). Same-origin only: the action runs on this site's page or in its
 * action-bridge frame. It returns what a student sees, never the answer keys.
 */
export function GET(req: Request) {
  const level = new URL(req.url).searchParams.get("level") === "remedial" ? "remedial" : "initial";
  const { simulation, ...content } = buildActivityContent(level);
  return Response.json({
    competencies: COMPETENCIES.map((c) => ({ id: c.id, title: c.title, subject: c.subject })),
    ...content,
    simulation,
    note: "Practice answers are checked only by OpenLab's server; answer keys are never published.",
  });
}
