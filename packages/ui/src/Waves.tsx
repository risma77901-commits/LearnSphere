import { waves } from "./engraving";

/** The interlaced lines behind a coloured band. Decoration only. */
export function Waves({ height = 800, y = 0.7 }: { height?: number; y?: number }) {
  const lines = waves(1440, 26, (x, phase) => height * y + (70 + 60 * Math.sin(x / 260 + 1.1)) * Math.sin(x / 115 + phase) + 40 * Math.sin(x / 420), 12);
  return (
    <svg className="waves" viewBox={`0 0 1440 ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {lines.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
