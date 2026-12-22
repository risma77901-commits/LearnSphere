"use client";

import { ForgePassport, PassportCard, type SignedPassport } from "@learnsphere/ui";
import { useEffect, useState } from "react";

/** What VerifyLab's sample says, so the card can be on screen before its signature arrives. */
const PREVIEW = {
  assessmentId: "asm_sample",
  competency: { id: "geo.plate-quake.01", title: "Explain how plate movement relates to earthquake types" },
  score: 5,
  maxScore: 12,
  threshold: 8,
  status: "not_mastered" as const,
  issuedAt: "2026-12-22T09:00:00.000Z",
};

/** A sample passport, really signed by VerifyLab, that visitors may try to forge. */
export function HeroPassport() {
  const [passport, setPassport] = useState<SignedPassport>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Through LearnSphere's own server: opening this page contacts no other site.
    fetch("/api/sample")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setPassport)
      .catch(() => setFailed(true));
  }, []);
  if (passport) return <ForgePassport passport={passport} note="Sample issued by VerifyLab" invite={{ bold: "Go on, give yourself full marks.", text: "We won't tell anyone. The signature will." }} />;
  return (
    <div className="forge">
      <PassportCard result={PREVIEW} signature="" check="checking" note="Sample issued by VerifyLab" />
      <p className="forge-verdict" role="status">
        {failed ? (
          <>
            <b>VerifyLab isn&apos;t answering, so this sample has no signature.</b> We can&apos;t sign one for it. That is the whole idea.
          </>
        ) : (
          "Fetching the signature from VerifyLab…"
        )}
      </p>
    </div>
  );
}
