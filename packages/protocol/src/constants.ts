/** Versi protokol antar-agent. Naikkan jika skema berubah tidak kompatibel. */
export const PROTOCOL_VERSION = "learnsphere-agent/0.1" as const;

/** Lokasi agent card di setiap situs. */
export const AGENT_CARD_PATH = "/.well-known/agent.json";

/** Satu-satunya kompetensi pada MVP. */
export const COMPETENCIES = [
  {
    id: "geo.plate-quake.01",
    title: "Menjelaskan hubungan pergerakan lempeng dengan jenis gempa",
    subject: "Geografi / IPA Kebumian",
  },
] as const;

export type CompetencyId = (typeof COMPETENCIES)[number]["id"];

export function findCompetency(id: string) {
  return COMPETENCIES.find((c) => c.id === id);
}
