/**
 * The line art of the three sites, drawn from formulas like the engraving on a banknote.
 * Pure functions that return SVG path data, so pages can render them on the server.
 */

export interface Line {
  d: string;
  /** Closed shapes are filled with the background, so nearer lines hide the ones behind them. */
  fill?: boolean;
}

type Point = [x: number, y: number];

const n1 = (n: number) => n.toFixed(1);
const path = (points: Point[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;

/** Points from `from` to `to` in `steps` equal steps, both ends included. */
function span(from: number, to: number, steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
}

/** Closed curve r = radius + swing * cos(petals * angle). Rotated copies of it make a rosette. */
export function rosette(radius: number, swing: number, petals: number): string {
  const steps = petals * 14;
  return `${path(
    span(0, 2 * Math.PI, steps).map((t): Point => {
      const r = radius + swing * Math.cos(petals * t);
      return [r * Math.cos(t), r * Math.sin(t)];
    }),
  )}Z`;
}

/** A band of interlaced waves, as printed behind the text of a passport. */
export function waves(width: number, strands: number, at: (x: number, phase: number) => number, step = 10): string[] {
  const xs = span(-20, width + 20, Math.round((width + 40) / step));
  return Array.from({ length: strands }, (_, j) => path(xs.map((x): Point => [x, at(x, (j * 2 * Math.PI) / strands)])));
}

/** Lines stacked from back to front, each closed far outside the frame. */
function ridges(width: number, height: number, count: number, y: (x: number, line: number, t: number) => number): Line[] {
  const xs = span(-8, width + 8, 150);
  return Array.from({ length: count }, (_, j) => {
    const line = xs.map((x): Point => [x, y(x, j, j / (count - 1))]);
    return { d: `${path(line)}L${width + 8} ${height + 40}L-8 ${height + 40}Z`, fill: true };
  });
}

/** Generations of a population, back to front, whose most common shade drifts to the right. */
function selection(w: number, h: number): Line[] {
  return ridges(w, h, 17, (x, j, t) => {
    const middle = w * (0.24 + 0.5 / (1 + Math.exp(-7 * (t - 0.5))));
    const u = (x - middle) / (w * 0.075);
    const wobble = Math.sin((x / w) * 61 + j * 2.1) * 0.6 + Math.sin((x / w) * 23 + j * 1.3) * 0.8;
    const peak = h * 0.27 * Math.exp((-u * u) / 2) * (1 + 0.05 * Math.sin((x / w) * 90 + j));
    return h * 0.3 + h * 0.66 * t - peak - wobble * Math.exp((-u * u) / 14);
  });
}

/** Poll results, back to front, closing in on one value as the samples grow. */
function sampling(w: number, h: number): Line[] {
  return ridges(w, h, 17, (x, j, t) => {
    const spread = w * (0.19 * (1 - t) ** 1.6 + 0.028);
    const peak = Math.min(h * 0.42, (h * 0.0074 * w) / spread + h * 0.02);
    const middle = w * (0.5 + 0.05 * Math.sin(j * 2.4) * (1 - t));
    const u = (x - middle) / spread;
    return h * 0.3 + h * 0.66 * t - peak * Math.exp((-u * u) / 2);
  });
}

/** An ocean plate bending down under a continent with a volcano on it. */
function plates(w: number, h: number): Line[] {
  const lines: Line[] = [];
  const surface = h * 0.34;
  const gap = h * 0.043;
  const trench = w * 0.36;
  const dip = (52 * Math.PI) / 180;
  const bend = h * 0.62;

  // The slab's top surface: flat, then curving down at the trench, then straight.
  const spine: [x: number, y: number, angle: number][] = [
    ...span(-10, trench, 40).map((x): [number, number, number] => [x, surface, 0]),
    ...span(0, dip, 22).map((a): [number, number, number] => [trench + bend * Math.sin(a), surface + bend * (1 - Math.cos(a)), a]),
  ];
  const [endX, endY] = spine[spine.length - 1];
  for (const l of span(0.06, 0.9, 14)) spine.push([endX + l * h * Math.cos(dip), endY + l * h * Math.sin(dip), dip]);
  const slab = (depth: number) => spine.map(([x, y, a]): Point => [x - Math.sin(a) * depth, y + Math.cos(a) * depth]);
  const top = slab(0);
  const slabX = (y: number) => {
    const i = top.findIndex((p) => p[1] > surface + 1 && p[1] >= y);
    if (i < 1) return top[top.length - 1][0];
    const [[x1, y1], [x2, y2]] = [top[i - 1], top[i]];
    return x1 + ((x2 - x1) * (y - y1)) / (y2 - y1 || 1);
  };

  for (let j = 0; j < 9; j++) {
    lines.push({ d: path(span(-5, w + 5, 60).map((x): Point => [x, h * (0.68 + j * 0.045) + Math.sin((x / w) * 5 + j * 0.35) * h * 0.02])) });
  }
  const bump = (u: number, at: number, width: number) => Math.exp(-(((u - at) / width) ** 2));
  for (let j = 0; j < 8; j++) {
    const base = surface - h * 0.012 + j * gap * 0.92;
    const strata = span(j ? Math.max(trench, slabX(base + 2)) : trench - 2, w + 4, 110).map((x): Point => {
      const u = x / w;
      const relief = h * (bump(u, 0.665, 0.028) * 0.2 + bump(u, 0.6, 0.05) * 0.06 + bump(u, 0.76, 0.06) * 0.09);
      return [x, base - relief * Math.exp(-j * 0.55) - Math.sin(u * 30 + j) * h * 0.004];
    });
    lines.push(j ? { d: path(strata) } : { d: `${path(strata)}L${w + 4} ${n1(h * 0.63)}L${n1(slabX(h * 0.63))} ${n1(h * 0.63)}Z`, fill: true });
  }
  lines.push({ d: `${path([...slab(0), ...slab(gap * 5.2).reverse()])}Z`, fill: true });
  for (let j = 1; j <= 5; j++) lines.push({ d: path(slab(j * gap * 0.88)) });
  return lines;
}

export const ENGRAVINGS = { plates, selection, sampling };
