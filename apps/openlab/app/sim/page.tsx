"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationInteraction } from "@learnsphere/protocol/shared";

type Boundary = SimulationInteraction["boundary"];

function classify(v: number): { boundary: Boundary; quakeType: string; detail: string } {
  if (v < -20)
    return { boundary: "konvergen", quakeType: "dangkal–dalam (subduksi)", detail: "Lempeng saling mendekat; lempeng samudra menunjam → gempa hingga ratusan km, potensi tsunami." };
  if (v > 20)
    return { boundary: "divergen", quakeType: "dangkal", detail: "Lempeng saling menjauh; magma naik → gempa dangkal, umumnya kecil–sedang." };
  return { boundary: "transform", quakeType: "dangkal (bisa kuat)", detail: "Lempeng bergeser mendatar; tegangan gesek menumpuk → gempa dangkal yang bisa kuat." };
}

/**
 * Simulasi sederhana. Di-embed LearnSphere via iframe;
 * setiap perubahan jenis batas dikirim ke parent via postMessage.
 */
export default function Sim() {
  const [v, setV] = useState(0);
  const c = classify(v);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current) return; // jangan catat posisi awal sebagai interaksi
    const t = setTimeout(() => {
      const msg: SimulationInteraction = { boundary: c.boundary, quakeType: c.quakeType, at: new Date().toISOString() };
      window.parent?.postMessage({ type: "openlab.sim.interaction", data: msg }, "*");
    }, 300);
    return () => clearTimeout(t);
  }, [c.boundary, c.quakeType]);

  const gap = v > 20 ? 30 : v < -20 ? -10 : 4;
  const shift = v >= -20 && v <= 20 ? v : 0;
  const depth = c.boundary === "konvergen" ? 150 : 40;

  return (
    <main style={{ padding: 16 }}>
      <svg viewBox="0 0 400 200" width="100%" style={{ background: "#e7f5ff", borderRadius: 8 }}>
        <rect x={0} y={60} width={200 - gap / 2} height={30} fill="#8d6e63" transform={`translate(0 ${-shift / 4})`} />
        <rect x={200 + gap / 2} y={60} width={200} height={30} fill="#a1887f" transform={`translate(0 ${shift / 4})`} />
        {c.boundary === "konvergen" && <polygon points="200,90 230,90 300,190 270,190" fill="#a1887f" opacity={0.6} />}
        <circle cx={205} cy={60 + depth / 2} r={8} fill="#e03131" />
        <text x={215} y={64 + depth / 2} fontSize={11}>fokus gempa</text>
      </svg>
      <label style={{ display: "block", marginTop: 12 }}>
        Arah gerak: <b>{v < -20 ? "mendekat" : v > 20 ? "menjauh" : "bergeser"}</b>
        <input type="range" min={-100} max={100} value={v} onChange={(e) => {
          touched.current = true;
          setV(+e.target.value);
        }} style={{ width: "100%" }} />
      </label>
      <div className="card">
        <b>Batas {c.boundary}</b> · gempa {c.quakeType}
        <p className="muted" style={{ margin: 0 }}>{c.detail}</p>
      </div>
    </main>
  );
}
