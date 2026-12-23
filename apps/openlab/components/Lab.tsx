"use client";

import type { Picture } from "@learnsphere/protocol/shared";
import { Engraving } from "@learnsphere/ui";
import { useState, type ReactNode } from "react";
import { SIMS } from "./sims";

/** The three simulations, one at a time. `children` goes above the tabs. */
export function Lab({ sims, children }: { sims: { picture: Picture; short: string; teaser: string }[]; children: ReactNode }) {
  const [open, setOpen] = useState(sims[0].picture);
  const Sim = SIMS[open];
  return (
    <div className="lab">
      <div className="lab-words">
        {children}
        <div className="lab-tabs" role="tablist" aria-label="Simulations">
          {sims.map((s) => (
            <button key={s.picture} type="button" role="tab" id={`tab-${s.picture}`} aria-selected={s.picture === open} aria-controls="lab-panel" onClick={() => setOpen(s.picture)}>
              <Engraving picture={s.picture} width={260} height={220} />
              <span>
                <b>{s.short}</b>
                <small>{s.teaser}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="lab-panel" role="tabpanel" id="lab-panel" aria-labelledby={`tab-${open}`}>
        <Sim key={open} />
      </div>
    </div>
  );
}
