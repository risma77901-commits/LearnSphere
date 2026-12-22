"use client";

import { fromBase64 } from "@learnsphere/protocol/shared";
import { useId, useMemo } from "react";
import { rosette } from "./engraving";

/** The signature's first bytes choose the petals, so every signature has a seal of its own. No signature, no seal. */
function rings(signature: string) {
  if (!signature) return [];
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(signature);
  } catch {
    bytes = new Uint8Array(8);
  }
  const b = (i: number, n: number) => (bytes[i] ?? 0) % n;
  return [
    { radius: 78, swing: 14, petals: 10 + b(0, 9), copies: 6 },
    { radius: 52, swing: 16 + b(1, 8), petals: 7 + b(2, 7), copies: 6 },
    { radius: 28, swing: 14 + b(3, 8), petals: 5 + b(4, 5), copies: 5 },
  ];
}

const CRACK = "H12L-9 -60L14 -22L-12 18L10 60L-8 110H";

/** A signature drawn as a wax-seal rosette. It cracks in two when the signature does not fit. */
export function Seal({ signature, broken = false }: { signature: string; broken?: boolean }) {
  const id = useId();
  const drawing = useMemo(
    () =>
      rings(signature).map((ring, i) => (
        <g key={i} strokeOpacity={0.8 - 0.08 * i}>
          {Array.from({ length: ring.copies }, (_, j) => (
            <path key={j} d={rosette(ring.radius, ring.swing, ring.petals)} transform={`rotate(${((360 / ring.petals / ring.copies) * j).toFixed(2)})`} />
          ))}
        </g>
      )),
    [signature],
  );
  return (
    <svg className={`seal${broken ? " broken" : ""}`} viewBox="-100 -100 200 200" aria-hidden>
      <clipPath id={`${id}a`}>
        <path d={`M-110 -110${CRACK}-110Z`} />
      </clipPath>
      <clipPath id={`${id}b`}>
        <path d={`M110 -110${CRACK}110Z`} />
      </clipPath>
      <g fill="none" stroke="currentColor" strokeWidth={0.9}>
        <g className="half-a">
          <g clipPath={`url(#${id}a)`}>{drawing}</g>
        </g>
        <g className="half-b">
          <g clipPath={`url(#${id}b)`}>{drawing}</g>
        </g>
      </g>
    </svg>
  );
}
