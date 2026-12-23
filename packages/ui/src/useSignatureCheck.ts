"use client";

import { UnsupportedCheckError, canonicalJson, verifySignature, type Signature } from "@learnsphere/protocol/shared";
import { useEffect, useState } from "react";

export type CheckState = "checking" | "genuine" | "forged" | "unsupported";

/** Check a signature in this browser, again whenever the payload changes. */
export function useSignatureCheck(payload: unknown, signature: Signature | undefined, publicKey: string | undefined): CheckState {
  const text = canonicalJson(payload);
  const [state, setState] = useState<{ text?: string; check: CheckState }>({ check: "checking" });
  useEffect(() => {
    if (!signature || !publicKey) return;
    let current = true;
    verifySignature(JSON.parse(text), signature, publicKey)
      .then((ok) => (ok ? "genuine" : "forged") as CheckState)
      .catch((e) => (e instanceof UnsupportedCheckError || !globalThis.crypto?.subtle ? "unsupported" : "forged") as CheckState)
      .then((check) => current && setState({ text, check }));
    return () => {
      current = false;
    };
  }, [text, signature, publicKey]);
  // A verdict only counts for the exact text it was made for.
  return state.text === text ? state.check : "checking";
}
