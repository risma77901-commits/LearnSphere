"use client";

import { useMemo, useState } from "react";
import { Choice, seeded, useReducedMotion, useReport, useSequence } from "./shared";

/** A town of 1,000 people. 300 of them are at the night market, and they like it more than the rest do. */
const COLUMNS = 40;
const ROWS = 25;
const MARKET_COLUMNS = 12;
const TOWN = COLUMNS * ROWS;

type Where = "random" | "market";
type Size = "small" | "large";
const SIZES: Record<Size, number> = { small: 10, large: 200 };
const CONDITIONS: { id: `${Where}-${Size}`; where: Where; size: Size; label: string }[] = [
  { id: "random-small", where: "random", size: "small", label: "10 at random" },
  { id: "random-large", where: "random", size: "large", label: "200 at random" },
  { id: "market-small", where: "market", size: "small", label: "10 at the market" },
  { id: "market-large", where: "market", size: "large", label: "200 at the market" },
];

function pick(from: number[], n: number, random: () => number): number[] {
  const pool = [...from];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

const everyone = Array.from({ length: TOWN }, (_, i) => i);
const isAtMarket = (person: number) => person % COLUMNS >= COLUMNS - MARKET_COLUMNS;
const marketGoers = everyone.filter(isAtMarket);
const others = everyone.filter((p) => !isAtMarket(p));

/** The same town every time: 243 of 300 market-goers and 177 of the other 700 say yes, 420 in all. */
const SAYS_YES = (() => {
  const random = seeded(2026);
  return new Set([...pick(marketGoers, 243, random), ...pick(others, 177, random)]);
})();
const TRUTH = (SAYS_YES.size / TOWN) * 100;

const share = (people: number[]) => (people.filter((p) => SAYS_YES.has(p)).length / people.length) * 100;
const whole = (n: number) => `${Math.round(n)}%`;

function Town({ asked, all }: { asked: Set<number>; all: boolean }) {
  return (
    <svg className="sim-scene" viewBox="0 0 412 266" role="img" aria-label="A town of 1,000 people, 300 of them at the night market on the right">
      <rect x={(COLUMNS - MARKET_COLUMNS) * 10 + 4} y={2} width={MARKET_COLUMNS * 10 + 4} height={262} rx={9} fill="#fbe9c6" />
      {everyone.map((p) => {
        const on = all || asked.has(p);
        return (
          <circle
            key={p}
            cx={(p % COLUMNS) * 10 + (isAtMarket(p) ? 11 : 6)}
            cy={Math.floor(p / COLUMNS) * 10 + 13}
            r={on ? 4.3 : 3}
            fill={on ? (SAYS_YES.has(p) ? "#1b6b3a" : "#e0701a") : isAtMarket(p) ? "#d3bd8f" : "#ccd1df"}
          />
        );
      })}
    </svg>
  );
}

function Key() {
  return (
    <span className="keys">
      <span className="key">Yes</span> <span className="key no">No</span>
    </span>
  );
}

/** One row per way of asking; every dot is a poll. */
function Results({ polls, current, revealed }: { polls: Record<string, number[]>; current: string; revealed: boolean }) {
  const width = 460;
  const left = 8;
  const right = 452;
  const row = 74;
  const x = (percent: number) => left + ((right - left) * percent) / 100;
  return (
    <svg className="sim-scene" viewBox={`0 0 ${width} ${row * 4 + 44}`} role="img" aria-label="Results of every poll so far, by who was asked and how many">
      {[0, 25, 50, 75, 100].map((p) => (
        <g key={p}>
          <line x1={x(p)} x2={x(p)} y1={22} y2={row * 4 + 18} stroke="var(--rule)" />
          <text x={x(p)} y={row * 4 + 36} fontSize={14.5} fill="var(--muted)" textAnchor={p === 0 ? "start" : p === 100 ? "end" : "middle"}>
            {p}%{p === 100 ? " yes" : ""}
          </text>
        </g>
      ))}
      {CONDITIONS.map((c, i) => {
        const base = 18 + row * (i + 1);
        const heights = new Map<number, number>();
        const results = polls[c.id] ?? [];
        const bin = c.size === "small" ? 10 : 2.5;
        return (
          <g key={c.id}>
            <line x1={left} x2={right} y1={base} y2={base} stroke="var(--rule)" />
            <text x={left} y={base - row + 22} fontSize={15.5} fontWeight={c.id === current ? 750 : 600} fill={c.id === current ? "var(--brand)" : "var(--ink-2)"}>
              {c.label}
            </text>
            {results.map((r, j) => {
              const slot = Math.round(r / bin) * bin;
              const level = heights.get(slot) ?? 0;
              heights.set(slot, level + 1);
              // Many polls in one place: overlap the dots a little instead of leaving the row.
              const step = Math.min(8.4, 42 / Math.max(1, results.filter((o) => Math.round(o / bin) * bin === slot).length));
              return <circle key={j} cx={x(slot)} cy={base - 5.5 - level * step} r={4.2} fill="var(--brand)" fillOpacity={0.85} stroke="#fff" strokeWidth={0.8} />;
            })}
          </g>
        );
      })}
      {revealed && (
        <g>
          <line x1={x(TRUTH)} x2={x(TRUTH)} y1={20} y2={row * 4 + 18} stroke="#d11f2f" strokeWidth={2.4} />
          <text x={x(TRUTH)} y={14} fontSize={15.5} fontWeight={750} fill="#d11f2f" textAnchor="middle">
            the truth: {TRUTH}%
          </text>
        </g>
      )}
    </svg>
  );
}

/** Ask 10 or 200 people, at random or at the night market, then find out what all 1,000 really think. */
export function Sampling() {
  const [where, setWhere] = useState<Where>("random");
  const [size, setSize] = useState<Size>("small");
  const [polls, setPolls] = useState<Record<string, number[]>>({});
  const [asked, setAsked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [touched, setTouched] = useState(false);
  const reduced = useReducedMotion();
  const sequence = useSequence();

  const state = `${where}-${size}` as const;
  const results = polls[state] ?? [];
  useReport(
    state,
    results.length ? (results.length === 1 ? `1 poll: ${whole(results[0])} said yes` : `${results.length} polls: between ${whole(Math.min(...results))} and ${whole(Math.max(...results))} said yes`) : undefined,
    touched,
  );

  const ask = () => {
    const sample = pick(where === "market" ? marketGoers : everyone, SIZES[size], Math.random);
    setTouched(true);
    setAsked(sample);
    setPolls((all) => ({ ...all, [state]: [...(all[state] ?? []), share(sample)].slice(-60) }));
  };
  const choose = (nextWhere: Where, nextSize: Size) => {
    sequence([], 0);
    setWhere(nextWhere);
    setSize(nextSize);
    setAsked([]);
  };
  const askedSet = useMemo(() => new Set(asked), [asked]);
  const yes = asked.filter((p) => SAYS_YES.has(p)).length;
  const misses = CONDITIONS.flatMap((c) => {
    const r = polls[c.id];
    return r?.length ? [{ label: c.label, miss: r.reduce((sum, p) => sum + Math.abs(p - TRUTH), 0) / r.length }] : [];
  });

  return (
    <div className="sim sim-sampling">
      <p className="sim-question">
        The town asks: <b>should the night market stay open until 2 am?</b>
      </p>
      <div className="sim-options">
        <Choice label="Who do you ask?" value={where} onChange={(w) => choose(w, size)} options={[{ value: "random", label: "Anyone in town, at random" }, { value: "market", label: "People at the night market" }]} />
        <Choice label="How many?" value={size} onChange={(s) => choose(where, s)} options={[{ value: "small", label: "10" }, { value: "large", label: "200" }]} />
      </div>
      <div className="sim-split">
        <figure>
          <Town asked={askedSet} all={revealed && !asked.length} />
          <figcaption>
            <span role="status">
              {asked.length ? (
                <>
                  <b>
                    {yes} of {asked.length} said yes: {whole((yes / asked.length) * 100)}.
                  </b>{" "}
                  <Key />
                </>
              ) : revealed ? (
                <>
                  <b>All 1,000 have answered: {TRUTH}% said yes.</b> <Key />
                </>
              ) : (
                <>
                  <b>1,000 people live here.</b> The 300 in the yellow part are at the night market.
                </>
              )}
            </span>
          </figcaption>
        </figure>
        <figure>
          <Results polls={polls} current={state} revealed={revealed} />
          <figcaption>Every dot is one poll.</figcaption>
        </figure>
      </div>
      <div className="actions">
        <button type="button" className="btn small" onClick={ask}>
          Ask {SIZES[size]} people
        </button>
        <button type="button" className="btn small quiet" onClick={() => sequence(Array.from({ length: 20 }, () => ask), reduced ? 0 : 90)}>
          Do that 20 times
        </button>
        <button
          type="button"
          className="btn small quiet"
          onClick={() => {
            sequence([], 0);
            setAsked([]);
            setRevealed(true);
          }}
        >
          Ask all 1,000
        </button>
      </div>
      {revealed && misses.length > 0 && (
        <p className="sim-say">
          <b>How far off were you, on average?</b> {misses.map((m) => `${m.label}: ${Math.round(m.miss)} points`).join(". ")}.
        </p>
      )}
    </div>
  );
}
