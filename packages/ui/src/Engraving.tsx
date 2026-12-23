import type { Picture } from "@learnsphere/protocol/shared";
import { ENGRAVINGS } from "./engraving";

/** A lesson's picture. Lines take the text colour; shapes are filled with --field, the band behind them. */
export function Engraving({ picture, width = 480, height = 300, className }: { picture: Picture; width?: number; height?: number; className?: string }) {
  return (
    <svg className={`engraving ${className ?? ""}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <g stroke="currentColor" strokeWidth={1.1} strokeOpacity={0.85} strokeLinejoin="round">
        {ENGRAVINGS[picture](width, height).map((line, i) => (
          <path key={i} d={line.d} fill={line.fill ? "var(--field)" : "none"} />
        ))}
      </g>
    </svg>
  );
}
