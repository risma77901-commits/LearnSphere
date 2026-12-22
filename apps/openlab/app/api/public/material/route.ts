import { COMPETENCIES, findCompetency } from "@learnsphere/protocol";
import { buildActivityContent } from "@/lib/content";

/**
 * Public, read-only learning material for OpenLab's agent network (site action
 * `get_learning_material`). Same-origin only: the action runs on this site's page or in its
 * action-bridge frame. It returns what a student sees, never the answer keys.
 */
export function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const level = params.get("level") === "remedial" ? "remedial" : "initial";
  const competency = findCompetency(params.get("competencyId") ?? COMPETENCIES[0].id);
  const competencies = COMPETENCIES.map((c) => ({ id: c.id, title: c.title, subject: c.subject }));
  if (!competency) return Response.json({ error: "Unknown competencyId", competencies }, { status: 404 });
  const { simulation, ...content } = buildActivityContent(competency.id, level);
  return Response.json({
    competencies,
    competencyId: competency.id,
    ...content,
    simulation,
    note: "Practice answers are checked only by OpenLab's server; answer keys are never published.",
  });
}
