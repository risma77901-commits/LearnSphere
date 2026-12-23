"use client";

import { SimulationInteraction, type ActivityResponse } from "@learnsphere/protocol/shared";
import { AgentMark } from "@learnsphere/ui";
import { useEffect, useRef, useState } from "react";

type SimulationInfo = ActivityResponse["simulation"];

/**
 * OpenLab's simulation in a frame. It runs on OpenLab's site, so everything it says is checked:
 * the message must come from this frame and this origin, and fit the shared schema.
 */
export function Simulation({ title, simulation, seen, onSeen }: { title: string; simulation: SimulationInfo; seen: SimulationInteraction[]; onSeen: (interaction: SimulationInteraction) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();
  const latest = useRef(onSeen);
  useEffect(() => {
    latest.current = onSeen;
  });

  useEffect(() => {
    const origin = new URL(simulation.embedUrl).origin;
    const receive = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "openlab.sim.size" && Number.isFinite(e.data.height)) setHeight(Math.min(2000, Math.max(240, e.data.height)));
      if (e.data?.type === "openlab.sim.interaction") {
        const interaction = SimulationInteraction.safeParse(e.data.data);
        if (interaction.success) latest.current(interaction.data);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [simulation.embedUrl]);

  const states = simulation.states ?? []; // Sessions from before December 2026 have none.
  const tried = states.filter((state) => seen.some((i) => i.state === state.id));
  return (
    <section className="part" data-site="openlab" aria-labelledby="simulation">
      <div className="part-head">
        <h2 id="simulation">{title}</h2>
        <span className="by openlab">
          <AgentMark agent="openlab" size={22} /> Runs on OpenLab
        </span>
      </div>
      <p>{simulation.description}</p>
      <div className="sim-box">
        <iframe ref={frame} src={simulation.embedUrl} className="sim-frame" title="OpenLab simulation" sandbox="allow-scripts allow-same-origin" style={height ? { height } : undefined} />
      </div>
      {states.length > 0 && (
        <div className="tried" role="status">
          <b>
            {tried.length} of {states.length} tried
          </b>
          <ul>
            {states.map((state) => (
              <li key={state.id} data-done={tried.includes(state)}>
                {state.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
