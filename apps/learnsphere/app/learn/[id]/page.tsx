import type { Metadata } from "next";
import { LearnView } from "@/components/LearnView";

export const metadata: Metadata = { title: "Your lesson", robots: { index: false } };

export default async function LearnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LearnView id={id} />;
}
