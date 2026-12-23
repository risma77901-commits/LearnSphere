import { sampleResult } from "@/lib/issued";

export const dynamic = "force-dynamic";

/** A signed sample result, for trying the signature check without sitting the exam. */
export async function GET() {
  return Response.json(await sampleResult());
}
