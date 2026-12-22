import { fetchAgentCard, keyFor, type AgentId, type SignedAssessmentResult } from "@learnsphere/protocol";
import type { SignedPassport } from "@learnsphere/ui";
import { OPENLAB_URL, VERIFYLAB_URL } from "./config";

/**
 * What the pages show about the other two sites. A visitor's browser never contacts OpenLab or
 * VerifyLab just by opening LearnSphere: this server asks them, and remembers the answer briefly.
 */
function remember<T>(ms: number, load: () => Promise<T>): () => Promise<T> {
  let kept: { until: number; value: Promise<T> } | undefined;
  return () => {
    if (!kept || kept.until < Date.now()) {
      const value = load();
      kept = { until: Date.now() + ms, value };
      value.catch(() => (kept = undefined));
    }
    return kept.value;
  };
}

/** Which of the three agents answer with a valid agent card right now. */
export const agentStatus = remember(60_000, async (): Promise<Record<AgentId, boolean>> => {
  const answers = (url: string) => fetchAgentCard(url).then(() => true, () => false);
  const [openlab, verifylab] = await Promise.all([answers(OPENLAB_URL), answers(VERIFYLAB_URL)]);
  return { learnsphere: true, openlab, verifylab };
});

/** VerifyLab's signed sample result, with the key from its agent card. */
export const samplePassport = remember(10 * 60_000, async (): Promise<SignedPassport> => {
  const [card, sample] = await Promise.all([
    fetchAgentCard(VERIFYLAB_URL),
    fetch(new URL("/api/public/sample", VERIFYLAB_URL), { cache: "no-store", signal: AbortSignal.timeout(10_000) }).then((r) => {
      if (!r.ok) throw new Error(`VerifyLab sample: HTTP ${r.status}`);
      return r.json() as Promise<SignedAssessmentResult>;
    }),
  ]);
  const publicKey = keyFor(card, sample.signature);
  if (!publicKey) throw new Error("The sample is signed with a key that isn't on VerifyLab's agent card.");
  return { result: sample.result, signature: sample.signature, publicKey };
});

