/** The plate-boundary model: geometry in kilometres (x across, y down, 0 at the surface) and simulated earthquakes. */

export type Motion = "convergent" | "transform" | "divergent";

export const WIDTH = 1200;
export const DEPTH = 700;
export const MAP_HEIGHT = 130;
export const ENOUGH = 120; // earthquakes per kind of motion

/** -100 is head-on, 0 is sideways, 100 is straight apart. */
export function motionOf(slider: number): Motion {
  return slider < -33 ? "convergent" : slider > 33 ? "divergent" : "transform";
}

export interface Quake {
  id: number;
  x: number;
  /** Position on the map strip, 0 to 1. */
  north: number;
  depth: number;
  magnitude: number;
}

export interface World {
  time: number;
  /** Transform fault: how far the sides have moved since they last slipped, and in all before that. */
  bend: number;
  slipped: number;
  breaksAt: number;
  nextId: number;
  quakes: Record<Motion, Quake[]>;
}

export const newWorld = (): World => ({ time: 0, bend: 0, slipped: 0, breaksAt: 1, nextId: 1, quakes: { convergent: [], transform: [], divergent: [] } });

/* ---- The sinking plate ---- */

const TRENCH = 420;
const DIP = (50 * Math.PI) / 180;
const BEND = 210;
const SLAB = 82; // thickness of the cold plate

type P = [x: number, y: number];
const line = (points: P[]) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/** Top surface of the sinking plate, `inside` km into it: flat, bending at the trench, then straight down at DIP. */
function slab(inside: number): P[] {
  const points: P[] = [[-20, inside]];
  for (let i = 0; i <= 24; i++) {
    const a = (DIP * i) / 24;
    points.push([TRENCH + BEND * Math.sin(a) - Math.sin(a) * inside, BEND * (1 - Math.cos(a)) + Math.cos(a) * inside]);
  }
  const [x, y] = points[points.length - 1];
  points.push([x + 760 / Math.tan(DIP), y + 760]);
  return points;
}

/** Where the top of the sinking plate is at a given depth, moved `inside` km into the plate. */
function slabAt(depth: number, inside: number): P {
  const bendDepth = BEND * (1 - Math.cos(DIP));
  if (depth < bendDepth) {
    const a = Math.acos(1 - depth / BEND);
    return [TRENCH + BEND * Math.sin(a) - Math.sin(a) * inside, depth + Math.cos(a) * inside];
  }
  const x = TRENCH + BEND * Math.sin(DIP) + (depth - bendDepth) / Math.tan(DIP);
  return [x - Math.sin(DIP) * inside, depth + Math.cos(DIP) * inside];
}

export const VOLCANO = slabAt(110, 0)[0] + 12;

const wedge: P[] = [];
for (let d = 0; d <= 105; d += 7) wedge.push(slabAt(d, 0));
const hill = (x: number) => 44 * Math.exp(-(((x - VOLCANO) / 20) ** 2)) + 16 * Math.exp(-(((x - VOLCANO - 40) / 70) ** 2)) + 9 * Math.exp(-(((x - VOLCANO - 190) / 90) ** 2));
const land: P[] = [];
for (let x = TRENCH + 26; x <= WIDTH + 20; x += 8) land.push([x, -7 - hill(x)]);

export const SUBDUCTION = {
  slab: `M${line(slab(0))}L${line(slab(SLAB).reverse())}Z`,
  slabCrust: `M${line(slab(0))}L${line(slab(11).reverse())}Z`,
  slabMiddle: `M${line(slab(SLAB * 0.55))}`,
  slabLabel: `translate(${slabAt(430, SLAB * 0.92).join(" ")}) rotate(50)`,
  continent: `M${line(land)}L${WIDTH + 20} 105L${line([...wedge].reverse())}Z`,
  land: `M${line(land)}L${WIDTH + 20} 26L${line([slabAt(26, 0), slabAt(0, 0)])}Z`,
  magma: `M${(VOLCANO - 12).toFixed(1)} 108C${VOLCANO - 26} 78 ${VOLCANO + 14} 46 ${VOLCANO} -48`,
};

/* ---- The spreading ridge ---- */

export const RIDGE = WIDTH / 2;
/** The plate thickens as it cools on its way out from the ridge. */
const lid = (x: number) => 7 + 84 * Math.sqrt(Math.abs(x - RIDGE) / RIDGE);
const seafloor = (x: number) => 6 - 17 * Math.exp(-Math.abs(x - RIDGE) / 130) + (Math.abs(x - RIDGE) < 7 ? 5 : 0);
const across = Array.from({ length: 122 }, (_, i) => -10 + i * 10);
export const SPREADING = {
  plate: `M${line(across.map((x): P => [x, seafloor(x)]))}L${line(across.map((x): P => [x, seafloor(x) + lid(x)]).reverse())}Z`,
  crust: `M${line(across.map((x): P => [x, seafloor(x)]))}L${line(across.map((x): P => [x, seafloor(x) + Math.min(9, lid(x))]).reverse())}Z`,
  magma: `M${RIDGE} -4C${RIDGE + 26} 40 ${RIDGE + 84} 92 ${RIDGE + 190} 176L${RIDGE - 190} 176C${RIDGE - 84} 92 ${RIDGE - 26} 40 ${RIDGE} -4Z`,
};

/* ---- The transform fault ---- */

export const FAULT = WIDTH / 2;

/** A row of crops crossing the fault: far away it moves with its plate, next to the fault it is stuck until the fault slips. */
export function cropRow(row: number, spacing: number, world: World, side: -1 | 1): string {
  const points: P[] = [];
  for (let i = 0; i <= 12; i++) {
    const away = (i / 12) ** 1.6 * FAULT;
    const shift = side * spacing * (world.slipped + world.bend * (1 - Math.exp(-away / 110)));
    points.push([FAULT + side * away, row * spacing + shift]);
  }
  return `M${line(points)}`;
}

/* ---- Earthquakes ---- */

function quake(world: World, motion: Motion, random: () => number, big = false): Quake {
  // Small earthquakes are common and large ones rare: magnitudes above the minimum fall off exponentially.
  const above = (minimum: number, mean: number, limit: number) => Math.min(limit, minimum - mean * Math.log(1 - random()));
  const base = { id: world.nextId, north: 0.08 + 0.84 * random() };
  if (motion === "divergent") {
    return { ...base, x: RIDGE + (random() - 0.5) * 34, depth: 1 + 10 * random(), magnitude: above(4.2, 0.36, 6.4) };
  }
  if (motion === "transform") {
    return { ...base, x: FAULT + (random() - 0.5) * 9, depth: 3 + 14 * random(), magnitude: big ? 7 + 0.9 * random() : above(4.2, 0.3, 5.9) };
  }
  const kind = random();
  if (kind < 0.09) return { ...base, x: VOLCANO - 40 + 330 * random(), depth: 3 + 18 * random(), magnitude: above(4.2, 0.4, 6.8) }; // inside the continent
  const depth = kind < 0.52 ? 4 + 66 * random() : kind < 0.78 ? 70 + 230 * random() ** 1.3 : 300 + 385 * random() ** 0.75;
  const [x, y] = slabAt(depth, 3 + 26 * random());
  return { ...base, x, depth: Math.min(y, 690), magnitude: above(4.5, 0.66, depth < 70 ? 9.1 : 8.2) };
}

/** Move the model on by a fraction of a second. `slider` sets the direction of the motion. */
export function advance(world: World, slider: number, seconds: number, random: () => number): World {
  const motion = motionOf(slider);
  const next: World = { ...world, time: world.time + seconds };
  const found: Quake[] = [];
  const add = (big = false) => {
    found.push(quake(next, motion, random, big));
    next.nextId++;
  };
  if (motion === "transform") {
    next.bend += seconds * 0.36 * Math.cos((slider * Math.PI) / 200);
    if (next.bend > next.breaksAt) {
      next.slipped += next.bend;
      next.bend = 0;
      next.breaksAt = 0.8 + 0.5 * random();
      add(true);
    }
  }
  if (random() < seconds * 8) add();
  if (found.length) next.quakes = { ...world.quakes, [motion]: [...world.quakes[motion], ...found] };
  return next;
}

export interface Findings {
  count: number;
  deepest: number;
  strongest: number;
}

export function findings(quakes: Quake[]): Findings | undefined {
  if (!quakes.length) return undefined;
  return {
    count: quakes.length,
    deepest: Math.max(1, Math.round(Math.max(...quakes.map((q) => q.depth)))),
    strongest: Math.max(...quakes.map((q) => q.magnitude)),
  };
}
