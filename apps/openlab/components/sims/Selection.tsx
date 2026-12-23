"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { Choice, normal, seeded, useReducedMotion, useReport, useSequence } from "./shared";

/** Shade runs from 0 (as pale as the sand) to 1 (as dark as the lava). A beetle keeps the one it hatched with. */
interface Beetle {
  id: number;
  shade: number;
  x: number;
  y: number;
  turn: number;
}
type Ground = "pale" | "dark";

const COUNT = 40;
const MEAL = 20; // beetles eaten per generation
const W = 640;
const H = 430;
const COLUMNS = 8;
const ROWS = 5;

const PALE = [226, 203, 160];
const DARK = [58, 51, 47];
const shadeColor = (s: number) => `rgb(${PALE.map((p, i) => Math.round(p + (DARK[i] - p) * s)).join(" ")})`;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const average = (beetles: Beetle[]) => beetles.reduce((sum, b) => sum + b.shade, 0) / beetles.length;
const percent = (n: number) => `${Math.round(n * 100)}%`;

/** Scatter a generation over the ground, one beetle to a cell so that none hides under another. */
function scatter(shades: number[], firstId: number, random: () => number): Beetle[] {
  const cells = Array.from({ length: COLUMNS * ROWS }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return shades.map((shade, i) => ({
    id: firstId + i,
    shade,
    x: ((cells[i] % COLUMNS) + 0.24 + 0.52 * random()) * (W / COLUMNS),
    y: (Math.floor(cells[i] / COLUMNS) + 0.24 + 0.52 * random()) * (H / ROWS),
    turn: Math.round(random() * 360),
  }));
}

function firstGeneration(varied: boolean, random: () => number): Beetle[] {
  return scatter(
    Array.from({ length: COUNT }, () => (varied ? clamp(0.5 + 0.17 * normal(random)) : 0.5)),
    0,
    random,
  );
}

/** Every young beetle gets two parents from the survivors and hatches close to their average shade. */
function nextGeneration(survivors: Beetle[], varied: boolean, firstId: number, random: () => number): Beetle[] {
  const parent = () => survivors[Math.floor(random() * survivors.length)].shade;
  return scatter(
    Array.from({ length: COUNT }, () => (varied ? clamp((parent() + parent()) / 2 + 0.11 * normal(random)) : 0.5)),
    firstId,
    random,
  );
}

/** The birds: the more a beetle stands out from the ground, the likelier it is to be caught. */
function hunt(beetles: Beetle[], alreadyEaten: Set<number>, ground: Ground, random: () => number): Set<number> {
  const eaten = new Set(alreadyEaten);
  const target = ground === "dark" ? 1 : 0;
  while (eaten.size < MEAL) {
    const left = beetles.filter((b) => !eaten.has(b.id));
    const weights = left.map((b) => 0.01 + Math.abs(b.shade - target) ** 2);
    let pick = random() * weights.reduce((a, b) => a + b, 0);
    eaten.add((left.find((_, i) => (pick -= weights[i]) <= 0) ?? left[0]).id);
  }
  return eaten;
}

function GroundTexture({ ground }: { ground: Ground }) {
  // Grit in many shades near the ground's own, so a matching beetle is hard to pick out.
  const grit = useMemo(() => {
    const random = seeded(7);
    return Array.from({ length: 520 }, () => ({ x: random() * W, y: random() * H, r: 0.8 + 3.4 * random() ** 3, tone: random() }));
  }, []);
  const base = ground === "dark" ? 0.96 : 0.03;
  return (
    <>
      <rect width={W} height={H} fill={shadeColor(base)} />
      {grit.map((g, i) => (
        <circle key={i} cx={g.x.toFixed(1)} cy={g.y.toFixed(1)} r={g.r.toFixed(1)} fill={shadeColor(ground === "dark" ? 0.72 + 0.33 * g.tone : 0.3 * g.tone)} />
      ))}
    </>
  );
}

function BeetleShape({ beetle, state }: { beetle: Beetle; state: "alive" | "eaten" | "missed" }) {
  return (
    <g transform={`translate(${beetle.x.toFixed(1)} ${beetle.y.toFixed(1)}) rotate(${beetle.turn})`}>
      <g className={`beetle ${state}`} fill={shadeColor(beetle.shade)} stroke={shadeColor(beetle.shade)}>
        <path d="M-9 -7L-17 -12M-10 1L-19 1M-9 8L-16 15M9 -7L17 -12M10 1L19 1M9 8L16 15M-3 -17L-8 -24M3 -17L8 -24" fill="none" strokeWidth={2.2} strokeLinecap="round" />
        <circle cy={-14} r={5.4} />
        <ellipse cy={2} rx={11} ry={14.5} />
        <path d="M0 -11V16M-9.5 -6Q0 -10 9.5 -6" fill="none" stroke="#000" strokeOpacity={0.16} strokeWidth={1.3} />
      </g>
    </g>
  );
}

/** Every generation as a line, the first one at the back, like the picture on the lesson card. */
function Generations({ history }: { history: number[][] }) {
  const width = 420;
  const height = 330;
  const shown = history.slice(-16);
  const gap = Math.min(16, 150 / Math.max(1, shown.length - 1));
  /** How many beetles have about this shade, at every 3 units along the graph. */
  const curves = shown.map((shades) => Array.from({ length: width / 3 + 1 }, (_, i) => shades.reduce((sum, s) => sum + Math.exp(-((((i * 3) / width - 0.06 - s * 0.88) / 0.045) ** 2) / 2), 0)));
  // Beetles all alike make a tall peak: draw it lower, so that the lines at the back still fit.
  const scale = Math.min(5.4, (height - 70 - (shown.length - 1) * gap) / Math.max(...curves.flat()));
  return (
    <svg className="sim-scene" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Shades in ${history.length} generations, from pale on the left to dark on the right`}>
      {curves.map((curve, g) => {
        const base = height - 62 - (shown.length - 1 - g) * gap;
        const line = curve.map((n, i) => `${i ? "L" : "M"}${i * 3} ${(base - n * scale).toFixed(1)}`).join("");
        const now = g === shown.length - 1;
        return (
          <g key={history.length - shown.length + g}>
            <path d={`${line}V${base + 30}H0Z`} fill="#fff" />
            <path d={line} fill="none" stroke="var(--brand)" strokeWidth={now ? 2.6 : 1.2} strokeOpacity={now ? 1 : 0.55} />
          </g>
        );
      })}
      <rect x={0} y={height - 60} width={width} height={60} fill="#fff" />
      {Array.from({ length: 21 }, (_, i) => (
        <rect key={i} x={width * (0.06 + 0.88 * (i / 21))} y={height - 52} width={width * 0.043} height={16} fill={shadeColor(i / 20)} />
      ))}
      <g fontSize={17} fill="var(--ink-2)">
        <text x={width * 0.06} y={height - 12}>
          pale
        </text>
        <text x={width * 0.945} y={height - 12} textAnchor="end">
          dark
        </text>
      </g>
    </svg>
  );
}

interface Note {
  from: number;
  to: number;
  generations: number;
}

const ROWS_NOTED = [
  { id: "pale-ground", label: "Pale sand" },
  { id: "dark-ground", label: "Dark lava" },
  { id: "no-variation", label: "Beetles all alike" },
];

/** Be the bird. The beetles you overlook have the next generation. */
export function Selection() {
  const id = useId();
  const [ground, setGround] = useState<Ground>("dark");
  const [varied, setVaried] = useState(true);
  const [beetles, setBeetles] = useState(() => firstGeneration(true, seeded(11)));
  const [eaten, setEaten] = useState<Set<number>>(new Set());
  const [phase, setPhase] = useState<"hunt" | "survivors">("hunt");
  const [history, setHistory] = useState(() => [beetles.map((b) => b.shade)]);
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const reduced = useReducedMotion();
  const sequence = useSequence();
  const field = useRef<SVGSVGElement>(null);

  const state = !varied ? "no-variation" : `${ground}-ground`;
  const note = notes[state];
  useReport(
    state,
    note && `After ${note.generations} ${note.generations === 1 ? "generation" : "generations"} the average beetle went from ${percent(note.from)} to ${percent(note.to)} dark`,
    touched,
  );

  // The model lives in a ref too, so a run of ten generations can move on without waiting for React.
  const model = useRef({ beetles, eaten, history });
  useEffect(() => {
    model.current = { beetles, eaten, history };
  }, [beetles, eaten, history]);

  const restart = (nextGround: Ground, nextVaried: boolean) => {
    sequence([], 0);
    const first = firstGeneration(nextVaried, Math.random);
    setGround(nextGround);
    setVaried(nextVaried);
    setBeetles(first);
    setEaten(new Set());
    setHistory([first.map((b) => b.shade)]);
    setPhase("hunt");
    setBusy(false);
    setTouched(true);
  };

  const breed = () => {
    const m = model.current;
    const young = nextGeneration(m.beetles.filter((b) => !m.eaten.has(b.id)), varied, m.beetles[0].id + COUNT, Math.random);
    const past = [...m.history, young.map((b) => b.shade)];
    model.current = { beetles: young, eaten: new Set(), history: past };
    setBeetles(young);
    setEaten(new Set());
    setHistory(past);
    setPhase("hunt");
    const mean = (shades: number[]) => shades.reduce((a, b) => a + b, 0) / shades.length;
    setNotes((n) => ({ ...n, [state]: { from: mean(past[0]), to: mean(past[past.length - 1]), generations: past.length - 1 } }));
  };

  const showSurvivors = (full: Set<number>) => {
    model.current.eaten = full;
    setEaten(full);
    setPhase("survivors");
  };

  /** Let the birds finish this generation and `more` after it. */
  const birds = (generations: number) => {
    setTouched(true);
    setBusy(true);
    const steps: (() => void)[] = [];
    for (let g = 0; g < generations; g++) steps.push(() => showSurvivors(hunt(model.current.beetles, model.current.eaten, ground, Math.random)), breed);
    steps.push(() => setBusy(false));
    sequence(steps, reduced ? 60 : generations > 1 ? 260 : 1100);
  };

  const catchAt = (e: PointerEvent<SVGSVGElement>) => {
    if (busy || phase !== "hunt" || !field.current) return;
    const box = field.current.getBoundingClientRect();
    const scale = W / box.width;
    const x = (e.clientX - box.left) * scale;
    const y = (e.clientY - box.top) * scale;
    const near = beetles
      .filter((b) => !eaten.has(b.id))
      .map((b) => ({ b, far: Math.hypot(b.x - x, b.y - y) }))
      .sort((p, q) => p.far - q.far)[0];
    if (!near || near.far > Math.max(26, 20 * scale)) return;
    setTouched(true);
    const full = new Set(eaten).add(near.b.id);
    if (full.size < MEAL) {
      setEaten(full);
      return;
    }
    setBusy(true);
    sequence([() => showSurvivors(full), breed, () => setBusy(false)], reduced ? 900 : 1700);
  };

  const now = average(beetles);
  const start = history[0].reduce((a, b) => a + b, 0) / COUNT;
  const generation = history.length;

  return (
    <div className="sim sim-selection">
      <div className="sim-options">
        <Choice label="Where do they live?" value={ground} onChange={(g) => restart(g, varied)} options={[{ value: "dark", label: "Dark lava" }, { value: "pale", label: "Pale sand" }]} />
        <Choice label="What do they inherit?" value={varied ? "varied" : "alike"} onChange={(v) => restart(ground, v === "varied")} options={[{ value: "varied", label: "Different shades" }, { value: "alike", label: "All the same shade" }]} />
      </div>
      <div className="sim-split">
        <figure>
          <svg ref={field} className="sim-scene field" data-phase={phase} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-field`} onPointerDown={catchAt}>
            <defs>
              <clipPath id="field">
                <rect width={W} height={H} rx={10} />
              </clipPath>
            </defs>
            <g clipPath="url(#field)">
              <GroundTexture ground={ground} />
              {beetles.map((b) => (
                <BeetleShape key={b.id} beetle={b} state={eaten.has(b.id) ? "eaten" : phase === "survivors" ? "missed" : "alive"} />
              ))}
            </g>
          </svg>
          <figcaption id={`${id}-field`}>
            <span role="status">
              {phase === "survivors" ? (
                <>
                  <b>These 20 got away.</b> They have the next generation.
                </>
              ) : (
                <>
                  <b>You are the bird.</b> Catch 20 beetles before they notice: {eaten.size} so far.
                </>
              )}
            </span>
          </figcaption>
        </figure>
        <figure>
          <Generations history={history} />
          <figcaption>
            <b>Generation {generation}.</b> The average beetle is {percent(now)} dark{generation > 1 ? `, and started at ${percent(start)}` : ""}.
          </figcaption>
        </figure>
      </div>
      <div className="actions">
        <button type="button" className="btn small" disabled={busy} onClick={() => birds(1)}>
          Let the birds do it
        </button>
        <button type="button" className="btn small quiet" disabled={busy} onClick={() => birds(10)}>
          Run 10 generations
        </button>
      </div>
      <table className="sim-notes">
        <caption>Your field notes</caption>
        <thead>
          <tr>
            <th scope="col">Beetles on</th>
            <th scope="col">Generations</th>
            <th scope="col">Average shade</th>
          </tr>
        </thead>
        <tbody>
          {ROWS_NOTED.map((row) => {
            const n = notes[row.id];
            return (
              <tr key={row.id} data-now={row.id === state}>
                <th scope="row">{row.label}</th>
                {n ? (
                  <>
                    <td>{n.generations}</td>
                    <td>
                      <i className="swatch" style={{ background: shadeColor(n.from) }} /> {percent(n.from)} dark, then <i className="swatch" style={{ background: shadeColor(n.to) }} /> {percent(n.to)}
                    </td>
                  </>
                ) : (
                  <td colSpan={2}>Not tried yet</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="sim-foot">
        <p>A simple model: 40 beetles, 20 eaten each generation, and young that hatch close to the average shade of two surviving parents. Each line in the graph is one generation, the first at the back.</p>
      </div>
    </div>
  );
}
