"use client";

import { memo, useEffect, useId, useRef, useState } from "react";
import {
  DEPTH,
  ENOUGH,
  FAULT,
  MAP_HEIGHT,
  RIDGE,
  SPREADING,
  SUBDUCTION,
  VOLCANO,
  WIDTH,
  advance,
  cropRow,
  findings,
  motionOf,
  newWorld,
  type Motion,
  type Quake,
  type World,
} from "./plates-model";
import { useFrames, useOnScreen, useReducedMotion, useReport, useWidth } from "./shared";

const SKY = 64;
const GAP = 16;
const TOP = -(SKY + GAP + MAP_HEIGHT);
const MAP_TOP = TOP;
const BIN = 50; // km of depth per bar

const MOTIONS: { id: Motion; button: string; label: string; stop: number; text: string }[] = [
  { id: "convergent", button: "Together", label: "Moving together", stop: -75, text: "One plate bends under the other and sinks. It is still cold, so it keeps snapping on the way down." },
  { id: "transform", button: "Sideways", label: "Sliding past each other", stop: 0, text: "Nothing sinks. The two sides stick, the crops bend, and then the fault lets go all at once." },
  { id: "divergent", button: "Apart", label: "Moving apart", stop: 75, text: "Hot rock rises into the gap, so only a thin lid is cold enough to snap." },
];

const TOO_WARM = "too warm to snap down here";

const depthColor = (km: number) => (km < 70 ? "#e8a200" : km < 300 ? "#e8590c" : "#9c1f55");

const Dots = memo(function Dots({ quakes, unit, live }: { quakes: Quake[]; unit: number; live: boolean }) {
  return quakes.map((q, i) => {
    const r = (1.9 + 1.45 * (q.magnitude - 4) ** 1.35) * unit;
    const ripple = live && i >= quakes.length - 4;
    return (
      <g key={q.id} fill={depthColor(q.depth)} stroke="#fff" strokeWidth={0.9 * unit}>
        <circle cx={q.x} cy={MAP_TOP + q.north * MAP_HEIGHT} r={r * 0.7} fillOpacity={0.9} />
        <circle cx={q.x} cy={q.depth} r={r} fillOpacity={0.9} />
        {ripple && <circle className="ripple" cx={q.x} cy={q.depth} r={r} fill="none" stroke={depthColor(q.depth)} strokeWidth={2 * unit} />}
      </g>
    );
  });
});

/** The surface from above. The arrows turn with the slider. */
function MapStrip({ motion, slider, world, unit }: { motion: Motion; slider: number; world: World; unit: number }) {
  const angle = (slider * Math.PI) / 200;
  const dx = Math.sin(angle) * 54;
  const dy = Math.cos(angle) * 42;
  const middle = MAP_TOP + MAP_HEIGHT / 2;
  const arrow = (x: number, side: 1 | -1) => (
    <line x1={x - (side * dx) / 2} y1={middle - (side * dy) / 2} x2={x + (side * dx) / 2} y2={middle + (side * dy) / 2} stroke="#fff" strokeWidth={3.4 * unit} markerEnd="url(#arrow)" />
  );
  const drift = (world.time * 26) % 92;
  return (
    <g clipPath="url(#map)">
      {motion === "convergent" && (
        <>
          <rect x={0} y={MAP_TOP} width={WIDTH} height={MAP_HEIGHT} fill="#7db1cd" />
          <path d={`M430 ${MAP_TOP - 5}q-26 40 -8 72t-6 72H${WIDTH + 5}V${MAP_TOP - 5}Z`} fill="#a9bb8b" />
          <path d={`M430 ${MAP_TOP - 5}q-26 40 -8 72t-6 72`} fill="none" stroke="#24506c" strokeWidth={11} />
          {[14, 58, 104].map((y) => (
            <path key={y} d={`M${VOLCANO - 15 + ((y * 7) % 18)} ${MAP_TOP + y + 12}l15 -24l15 24Z`} fill="#6b5548" />
          ))}
        </>
      )}
      {motion === "divergent" && (
        <>
          <rect x={0} y={MAP_TOP} width={WIDTH} height={MAP_HEIGHT} fill="#7db1cd" />
          {Array.from({ length: 8 }, (_, i) => i * 92 + drift).flatMap((d) =>
            [RIDGE - d - 40, RIDGE + d].map((x) => <rect key={`${d}-${x}`} x={x} y={MAP_TOP} width={40} height={MAP_HEIGHT} fill="#6aa2c1" />),
          )}
          <path d={`M${RIDGE} ${MAP_TOP - 5}v${MAP_HEIGHT + 10}`} stroke="#e8590c" strokeWidth={9} />
        </>
      )}
      {motion === "transform" && (
        <>
          <rect x={0} y={MAP_TOP} width={WIDTH} height={MAP_HEIGHT} fill="#a9bb8b" />
          <g transform={`translate(0 ${MAP_TOP})`} fill="none" stroke="#7f9a58" strokeWidth={9}>
            {([-1, 1] as const).flatMap((side) => {
              // Rows repeat for ever, so draw the ones that are in view after all the slipping so far.
              const first = Math.round(-side * world.slipped) - 3;
              return Array.from({ length: 11 }, (_, i) => first + i).map((row) => (
                <path key={`${side}${row}`} d={cropRow(row, 26, world, side)} stroke={row % 4 === 0 ? "#f3ecd2" : undefined} />
              ));
            })}
          </g>
          <path d={`M${FAULT} ${MAP_TOP - 5}v${MAP_HEIGHT + 10}`} stroke="#3d3a2c" strokeWidth={5} />
        </>
      )}
      {arrow(344, -1)}
      {arrow(960, 1)}
    </g>
  );
}

function Section({ motion, world, unit }: { motion: Motion; world: World; unit: number }) {
  const conveyor = { strokeDasharray: "26 22", strokeDashoffset: -((world.time * 26) % 48), stroke: "#fff", strokeOpacity: 0.55, strokeWidth: 5, fill: "none" };
  const label = { fontSize: 13 * unit, fill: "#0e1530" };
  if (motion === "convergent") {
    return (
      <>
        <rect x={0} y={-11} width={460} height={20} fill="#7db1cd" />
        <path d={SUBDUCTION.continent} fill="#b3bdd6" />
        <path d={SUBDUCTION.land} fill="#a9bb8b" />
        <path d={SUBDUCTION.magma} className="flow" fill="none" stroke="#e03131" strokeWidth={8} strokeLinecap="round" />
        <path d={SUBDUCTION.slab} fill="#93a3c7" />
        <path d={SUBDUCTION.slabCrust} fill="#53648f" />
        <path d={SUBDUCTION.slabMiddle} {...conveyor} />
        <g {...label}>
          {unit < 2.3 && <text x={150} y={-24}>Ocean plate</text>}
          <text x={418} y={-24} textAnchor="middle">Trench</text>
          <text x={VOLCANO + 30} y={-34}>Volcano</text>
          <text x={WIDTH - 20} y={-26} textAnchor="end">Continent</text>
          <text transform={SUBDUCTION.slabLabel} fill="#fff" fontWeight={650} textAnchor="middle">
            cold plate, sinking
          </text>
        </g>
      </>
    );
  }
  if (motion === "divergent") {
    return (
      <>
        <rect x={0} y={-22} width={WIDTH} height={40} fill="#7db1cd" />
        <path d={SPREADING.magma} fill="url(#magma)" />
        <path d={SPREADING.plate} fill="#93a3c7" />
        <path d={SPREADING.crust} fill="#53648f" />
        <path d={`M${RIDGE + 60} 26L${WIDTH} 48`} {...conveyor} />
        <path d={`M${RIDGE - 60} 26L0 48`} {...conveyor} />
        <g {...label} textAnchor="middle">
          <text x={RIDGE} y={-32}>Ridge on the sea floor</text>
          <text x={RIDGE} y={120}>hot rock rising</text>
          <text x={RIDGE} y={400}>{TOO_WARM}</text>
        </g>
      </>
    );
  }
  return (
    <>
      <rect x={-10} y={-7} width={WIDTH + 20} height={97} fill="#b3bdd6" />
      <rect x={-10} y={-9} width={WIDTH + 20} height={13} fill="#a9bb8b" />
      <path d={`M${FAULT} -9V90`} stroke="#3d3a2c" strokeWidth={5} />
      {/* In the cut, the plates move towards and away from you: an arrow tip and an arrow tail. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${FAULT + side * 130} 44)`} stroke="#0e1530" strokeWidth={1.6 * unit} fill="none">
          <circle r={9 * unit} fill="#fff" />
          {side < 0 ? <path d={`M${-6 * unit} ${-6 * unit}L${6 * unit} ${6 * unit}M${6 * unit} ${-6 * unit}L${-6 * unit} ${6 * unit}`} /> : <circle r={2.4 * unit} fill="#0e1530" />}
        </g>
      ))}
      <g {...label} textAnchor="middle">
        <text x={FAULT} y={-24}>Fault</text>
        <text x={FAULT} y={400}>{TOO_WARM}</text>
      </g>
    </>
  );
}

/** Push two plates together, slide them past each other or pull them apart, and watch how deep the ground breaks. */
export function Plates() {
  const id = useId();
  const [slider, setSlider] = useState(-75);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);
  const [world, setWorld] = useState(newWorld);
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<SVGGElement>(null);
  const [svg, width] = useWidth<SVGSVGElement>(760);
  const unit = WIDTH / width; // SVG units per CSS pixel
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(root);

  const motion = motionOf(slider);
  const quakes = world.quakes[motion];
  const found = findings(quakes);
  const done = quakes.length >= ENOUGH;
  const running = onScreen && !paused && !done && !reduced;
  useFrames(running, (seconds) => setWorld((w) => advance(w, slider, seconds, Math.random)));

  // Without animation, show the finished pattern straight away.
  useEffect(() => {
    if (!reduced || done) return;
    setWorld((w) => {
      while (w.quakes[motion].length < ENOUGH) w = advance(w, slider, 0.1, Math.random);
      return w;
    });
  }, [reduced, done, motion, slider]);

  const latest = quakes[quakes.length - 1];
  const jolt = running && latest && latest.magnitude >= 7 ? latest.id : undefined;
  useEffect(() => {
    if (jolt) scene.current?.animate([0, 7, -6, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 380);
  }, [jolt]);

  // Three seconds of earthquakes is enough to have seen something.
  useReport(motion, found && found.count >= 24 ? `Deepest ${found.deepest} km, strongest M ${found.strongest.toFixed(1)}` : undefined, touched);

  const move = (value: number) => {
    setTouched(true);
    setPaused(false);
    setSlider(value);
  };
  const bars = Array.from({ length: DEPTH / BIN }, (_, i) => quakes.filter((q) => Math.min(q.depth, DEPTH - 1) / BIN >= i && q.depth / BIN < i + 1).length);
  const most = Math.max(8, ...bars);
  const axis = 58 * unit;
  const current = MOTIONS.find((m) => m.id === motion)!;

  return (
    <div className="sim sim-plates" ref={root}>
      <svg ref={svg} className="sim-scene" viewBox={`0 ${TOP} ${WIDTH} ${DEPTH - TOP}`} role="img" aria-label={`Two plates ${current.label.toLowerCase()}, seen from above and cut through to a depth of 700 kilometres`}>
        <defs>
          <linearGradient id="mantle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbe3c8" />
            <stop offset="1" stopColor="#f1b98a" />
          </linearGradient>
          <linearGradient id="magma" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e8590c" />
            <stop offset="1" stopColor="#e8590c" stopOpacity="0" />
          </linearGradient>
          <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10Z" fill="#fff" />
          </marker>
          <clipPath id="map">
            <rect x={0} y={MAP_TOP} width={WIDTH} height={MAP_HEIGHT} rx={5 * unit} />
          </clipPath>
          <clipPath id="cut">
            <rect x={0} y={-SKY} width={WIDTH} height={DEPTH + SKY} rx={5 * unit} />
          </clipPath>
        </defs>
        <MapStrip motion={motion} slider={slider} world={world} unit={unit} />
        <g clipPath="url(#cut)">
          <rect x={0} y={-SKY} width={WIDTH} height={SKY + 10} fill="#e6f0f6" />
          <g ref={scene}>
            <rect x={-20} y={0} width={WIDTH + 40} height={DEPTH} fill="url(#mantle)" />
            {[100, 300, 500].map((km) => (
              <line key={km} x1={0} x2={WIDTH} y1={km} y2={km} stroke="#0e1530" strokeOpacity={0.14} strokeWidth={unit} />
            ))}
            <Section motion={motion} world={world} unit={unit} />
            {bars.map((n, i) => n > 0 && <rect key={i} x={axis} y={i * BIN + 4} width={(n / most) * 270} height={BIN - 8} rx={3} fill={depthColor(i * BIN + 25)} />)}
            <Dots quakes={quakes} unit={unit} live={running} />
          </g>
          <g fontSize={13 * unit} fill="#0e1530">
            {[100, 300, 500].map((km) => (
              <text key={km} x={8 * unit} y={km + 15 * unit}>
                {km} km
              </text>
            ))}
            <text x={8 * unit} y={DEPTH - 7 * unit}>
              700 km
            </text>
          </g>
        </g>
        <g fontSize={13 * unit} fontWeight={650} fill="#0e1530" stroke="#fff" strokeWidth={3.4 * unit} strokeLinejoin="round" paintOrder="stroke">
          <text x={8 * unit} y={MAP_TOP + 18 * unit}>
            From above
          </text>
        </g>
      </svg>

      <div className="sim-panel">
        <div className="sim-slider">
          <label htmlFor={id}>Which way do the plates move?</label>
          <input id={id} type="range" min={-100} max={100} value={slider} aria-valuetext={current.label} onChange={(e) => move(Number(e.target.value))} />
          <div className="sim-stops">
            {MOTIONS.map((m) => (
              <button key={m.id} type="button" aria-pressed={m.id === motion} onClick={() => move(m.stop)}>
                {m.button}
              </button>
            ))}
          </div>
        </div>
        <p className="sim-say" aria-live="polite">
          <b>{current.label}.</b> {current.text}
        </p>
      </div>

      <table className="sim-notes">
        <caption>Your field notes</caption>
        <thead>
          <tr>
            <th scope="col">Plates</th>
            <th scope="col">Deepest</th>
            <th scope="col">Strongest</th>
            <th scope="col">Recorded</th>
          </tr>
        </thead>
        <tbody>
          {MOTIONS.map((m) => {
            const f = findings(world.quakes[m.id]);
            return (
              <tr key={m.id} data-now={m.id === motion}>
                <th scope="row">{m.label}</th>
                {f ? (
                  <>
                    <td>{f.deepest} km</td>
                    <td>M {f.strongest.toFixed(1)}</td>
                    <td>{f.count}</td>
                  </>
                ) : (
                  <td colSpan={3}>Not tried yet</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="sim-foot">
        <p>Simulated earthquakes. Depth is to scale; sea, volcano and crops are drawn larger. Bars on the left count earthquakes at each depth.</p>
        <div>
          {!reduced && !done && (
            <button type="button" onClick={() => setPaused(!paused)}>
              {paused ? "Continue" : "Pause"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setWorld(newWorld());
              setPaused(false);
            }}
          >
            Clear the notes
          </button>
        </div>
      </div>
    </div>
  );
}
