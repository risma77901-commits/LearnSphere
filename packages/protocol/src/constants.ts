/** Inter-agent protocol version. Bump it on incompatible schema changes. */
export const PROTOCOL_VERSION = "learnsphere-agent/0.1" as const;

/** Agent card location on every site. */
export const AGENT_CARD_PATH = "/.well-known/agent.json";

/** The single competency in the MVP. */
export const COMPETENCIES = [
  {
    id: "geo.plate-quake.01",
    title: "Explain how plate movement relates to earthquake types",
    subject: "Geography / Earth Science",
  },
] as const;

export type CompetencyId = (typeof COMPETENCIES)[number]["id"];

export function findCompetency(id: string) {
  return COMPETENCIES.find((c) => c.id === id);
}
