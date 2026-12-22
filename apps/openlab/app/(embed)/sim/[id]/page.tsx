import { COMPETENCIES } from "@learnsphere/protocol/shared";
import { notFound } from "next/navigation";
import { EmbeddedSim } from "@/components/EmbeddedSim";

export const dynamicParams = false;
export const generateStaticParams = () => COMPETENCIES.map((c) => ({ id: c.picture }));

export default async function SimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const competency = COMPETENCIES.find((c) => c.picture === id);
  if (!competency) notFound();
  return <EmbeddedSim picture={competency.picture} />;
}
