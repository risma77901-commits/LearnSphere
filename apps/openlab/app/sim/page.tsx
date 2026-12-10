"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationInteraction } from "@learnsphere/protocol/shared";

type Boundary = SimulationInteraction["boundary"];

function classify(v: number): { boundary: Boundary; quakeType: string; detail: string } {
  if (v < -20)
    return { boundary: "convergent", quakeType: "shallow to deep (subduction)", detail: "Plates move together; the oceanic plate sinks → earthquakes down to hundreds of km, tsunami risk." };
  if (v > 20)
    return { boundary: "divergent", quakeType: "shallow", detail: "Plates move apart; magma rises → shallow earthquakes, usually small to moderate." };
  return { boundary: "transform", quakeType: "shallow (can be strong)", detail: "Plates slide past each other; friction stress builds up → shallow earthquakes that can be strong." };
}

/**
 * Simple simulation. LearnSphere embeds it in an iframe;
 * every change of boundary type is sent to the parent via postMessage.
 */
export default function Sim() {
  const [v, setV] = useState(0);
  const c = classify(v);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current) return; // do not record the initial position as an interaction
    const t = setTimeout(() => {
      const msg: SimulationInteraction = { boundary: c.boundary, quakeType: c.quakeType, at: new Date().toISOString() };
      window.parent?.postMessage({ type: "openlab.sim.interaction", data: msg }, "*");
    }, 300);
    return () => clearTimeout(t);
  }, [c.boundary, c.quakeType]);

  const gap = v > 20 ? 30 : v < -20 ? -10 : 4;
  const shift = v >= -20 && v <= 20 ? v : 0;
  const depth = c.boundary === "convergent" ? 150 : 40;

  return (
    <main style={{ padding: 16 }}>
      <svg viewBox="0 0 400 200" width="100%" style={{ background: "#e7f5ff", borderRadius: 8 }}>
        <rect x={0} y={60} width={200 - gap / 2} height={30} fill="#8d6e63" transform={`translate(0 ${-shift / 4})`} />
        <rect x={200 + gap / 2} y={60} width={200} height={30} fill="#a1887f" transform={`translate(0 ${shift / 4})`} />
        {c.boundary === "convergent" && <polygon points="200,90 230,90 300,190 270,190" fill="#a1887f" opacity={0.6} />}
        <circle cx={205} cy={60 + depth / 2} r={8} fill="#e03131" />
        <text x={215} y={64 + depth / 2} fontSize={11}>focus</text>
      </svg>
      <label style={{ display: "block", marginTop: 12 }}>
        Plate motion: <b>{v < -20 ? "moving together" : v > 20 ? "moving apart" : "sliding past"}</b>
        <input type="range" min={-100} max={100} value={v} onChange={(e) => {
          touched.current = true;
          setV(+e.target.value);
        }} style={{ width: "100%" }} />
      </label>
      <div className="card">
        <b>{c.boundary[0].toUpperCase() + c.boundary.slice(1)} boundary</b> · {c.quakeType} earthquakes
        <p className="muted" style={{ margin: 0 }}>{c.detail}</p>
      </div>
    </main>
  );
}
