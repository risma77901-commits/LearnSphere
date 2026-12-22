"use client";

import { AgentMark } from "./AgentMark";
import { waves } from "./engraving";
import { mrzLines, type PassportFields } from "./mrz";
import { Seal } from "./Seal";
import type { CheckState } from "./useSignatureCheck";

const STAMPS: Record<Exclude<CheckState, "checking">, { title: string; note: string }> = {
  genuine: { title: "Genuine", note: "signature checks out" },
  forged: { title: "Not genuine", note: "signature doesn't fit" },
  unsupported: { title: "Can't check", note: "browser too old for this" },
};

const PAPER = [0, 1, 2].map((band) =>
  waves(640, 12, (x, phase) => 110 + band * 105 + (34 + 26 * Math.sin(x / 90 + band * 2)) * Math.sin(x / 38 + phase + band) + 18 * Math.sin(x / 140 + band), 8),
);

/** Dates read the same on the server and in every browser. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

export function statusLabel(status: PassportFields["status"]): string {
  return status === "mastered" ? "Mastered" : "Not yet mastered";
}

/** The Learning Passport. It prints whatever `result` says; `check` is the verdict on it. */
export function PassportCard({ result, signature, check, note }: { result: PassportFields; signature: string; check: CheckState; note: string }) {
  const [line1, line2] = mrzLines(result);
  const stamp = check === "checking" ? undefined : STAMPS[check];
  return (
    <div className="pass" data-check={check}>
      <svg className="pass-paper" viewBox="0 0 640 450" preserveAspectRatio="none" aria-hidden>
        {PAPER.map((lines, band) => (
          <g key={band} className={`paper-${band}`}>
            {lines.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        ))}
      </svg>
      <div className="pass-top">
        <b>Learning Passport</b>
        <span>
          <AgentMark agent="verifylab" size={20} /> {note}
        </span>
      </div>
      <div className="pass-main">
        <div className="pass-photo">
          <Seal signature={signature} broken={check === "forged"} />
        </div>
        <dl className="pass-fields">
          <div className="wide">
            <dt>Competency</dt>
            <dd>{result.competency.title}</dd>
          </div>
          <div className="wide score">
            <dt>Score</dt>
            <dd>
              {result.score} / {result.maxScore}
            </dd>
          </div>
          <div>
            <dt>Result</dt>
            <dd>{statusLabel(result.status)}</dd>
          </div>
          <div>
            <dt>Issued</dt>
            <dd>{formatDate(result.issuedAt)}</dd>
          </div>
        </dl>
      </div>
      {stamp && (
        <div className="stamp" key={check}>
          {stamp.title}
          <small>{stamp.note}</small>
        </div>
      )}
      <div className="mrz" aria-hidden>
        {line1}
        <br />
        {line2}
      </div>
    </div>
  );
}
