import type { AgentId } from "@learnsphere/protocol/shared";
import { rosette } from "./engraving";

/** Each site has its own knot: five loops for LearnSphere, three for OpenLab, four for VerifyLab. */
const KNOTS: Record<AgentId, { petals: number; swing: number }> = {
  learnsphere: { petals: 5, swing: 3.6 },
  openlab: { petals: 3, swing: 4.2 },
  verifylab: { petals: 4, swing: 3.9 },
};

export const AGENT_NAMES: Record<AgentId, string> = { learnsphere: "LearnSphere", openlab: "OpenLab", verifylab: "VerifyLab" };

/** A site's mark: its knot on a disc. Colours follow --mark (disc) and --mark-line (knot). */
export function AgentMark({ agent, size = 32 }: { agent: AgentId; size?: number }) {
  const { petals, swing } = KNOTS[agent];
  const d = rosette(8.6, swing, petals);
  return (
    <svg className={`mark mark-${agent}`} width={size} height={size} viewBox="-16 -16 32 32" aria-hidden>
      <circle r={16} fill="var(--mark)" />
      <g fill="none" stroke="var(--mark-line)" strokeWidth={1.7}>
        <path d={d} transform="rotate(-90)" />
        <path d={d} transform={`rotate(${180 / petals - 90})`} />
      </g>
    </svg>
  );
}
