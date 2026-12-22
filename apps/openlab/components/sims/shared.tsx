"use client";

import type { SimulationInteraction } from "@learnsphere/protocol/shared";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** Small seeded random generator (mulberry32), so the server and the browser draw the same first picture. */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normally distributed number with mean 0 and standard deviation 1. */
export function normal(random: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/**
 * Tell the page that embeds the simulation what the student saw, once they have touched it.
 * The host page gets one message per state, and an update when the observation changes.
 */
export function useReport(state: string, observation: string | undefined, touched: boolean) {
  useEffect(() => {
    if (!touched || !observation || window.parent === window) return;
    const timer = setTimeout(() => {
      const data: SimulationInteraction = { state, observation, at: new Date().toISOString() };
      window.parent.postMessage({ type: "openlab.sim.interaction", data }, "*");
    }, 500);
    return () => clearTimeout(timer);
  }, [state, observation, touched]);
}

/** True while the element is on screen and the tab is visible. */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return onScreen;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Call `step` with the seconds since the last call, about 30 times a second, while `running`. */
export function useFrames(running: boolean, step: (seconds: number) => void) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      if (now - last >= 30) {
        latest.current(Math.min(0.1, (now - last) / 1000)); // A tab that slept doesn't jump ahead.
        last = now;
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
}

/** Rendered width in CSS pixels, so labels inside an SVG can keep a readable size. */
export function useWidth<T extends Element>(initial: number): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => entry.contentRect.width && setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** A row of options where exactly one is on. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="choice-row" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Run a list of steps with a pause between them. A new run, or leaving the page, stops the old one. */
export function useSequence(): (steps: (() => void)[], pauseMs: number) => void {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return useCallback((steps, pauseMs) => {
    clearTimeout(timer.current);
    const next = (i: number) => {
      if (i >= steps.length) return;
      steps[i]();
      timer.current = setTimeout(() => next(i + 1), pauseMs);
    };
    next(0);
  }, []);
}
