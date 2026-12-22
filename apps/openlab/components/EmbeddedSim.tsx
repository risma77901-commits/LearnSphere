"use client";

import { COMPETENCIES, type Picture } from "@learnsphere/protocol/shared";
import { useEffect, useRef } from "react";
import { SIMS } from "./sims";

/** One simulation, filling its frame. It tells the host page how tall it is, so nothing is cut off. */
export function EmbeddedSim({ picture }: { picture: Picture }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current || window.parent === window) return;
    const observer = new ResizeObserver(() => {
      window.parent.postMessage({ type: "openlab.sim.size", height: Math.ceil(root.current?.getBoundingClientRect().height ?? 0) }, "*");
    });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  const Sim = SIMS[picture];
  return (
    <main ref={root}>
      <h1 className="sr-only">{COMPETENCIES.find((c) => c.picture === picture)?.short}</h1>
      <Sim />
    </main>
  );
}
