"use client";

import type { AssessmentResult, Signature } from "@learnsphere/protocol/shared";
import { useId, useState } from "react";
import { PassportCard } from "./PassportCard";
import { useSignatureCheck } from "./useSignatureCheck";

export interface SignedPassport {
  result: AssessmentResult;
  signature: Signature;
  /** VerifyLab's published key, from its agent card. */
  publicKey: string;
}

/**
 * A signed passport with a slider that forges its score. Every position is checked against
 * the real signature in the visitor's browser.
 */
export function ForgePassport({ passport, note, invite }: { passport: SignedPassport; note: string; invite: { bold: string; text: string } }) {
  const id = useId();
  const signed = passport.result;
  const [score, setScore] = useState(signed.score);
  const shown: AssessmentResult = score === signed.score ? signed : { ...signed, score, status: score >= signed.threshold ? "mastered" : "not_mastered" };
  const check = useSignatureCheck(shown, passport.signature, passport.publicKey);
  const step = Number.isInteger(signed.score) ? 1 : 0.5;
  return (
    <div className="forge">
      <PassportCard result={shown} signature={passport.signature.value} check={check} note={note} />
      <div className="forge-desk">
        <label htmlFor={id}>Change the score</label>
        <input id={id} type="range" min={0} max={signed.maxScore} step={step} value={score} onChange={(e) => setScore(Number(e.target.value))} />
        <output htmlFor={id}>{score}</output>
      </div>
      <p className="forge-verdict" role="status">
        {check === "unsupported" ? (
          <>
            <b>This browser can't check Ed25519 signatures.</b> Any browser updated since mid-2025 can.
          </>
        ) : shown === signed ? (
          <>
            <b>{invite.bold}</b> {invite.text}
          </>
        ) : (
          <>
            <b>Nice try.</b> VerifyLab signed {signed.score} out of {signed.maxScore}, and this copy says {score}. The check runs in your browser, so nobody had to take our word for it.
          </>
        )}
      </p>
    </div>
  );
}
