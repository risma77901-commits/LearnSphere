"use client";

import type { CompetencyId } from "@learnsphere/protocol/shared";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

/** Starts a session and opens it. `tour` uses VerifyLab's specimen paper and prepared answers. */
export function StartLesson({ competencyId, tour = false, className = "btn", children }: { competencyId: CompetencyId; tour?: boolean; className?: string; children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();

  async function start() {
    setBusy(true);
    setErr(undefined);
    try {
      const res = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ competencyId, tour }) });
      const data = await res.json().catch(() => ({ error: `LearnSphere answered HTTP ${res.status}. Please try again.` }));
      if (!res.ok || !data.id) throw new Error(data.error ?? `HTTP ${res.status}`);
      router.push(`/learn/${data.id}`);
    } catch (e) {
      // Network errors and timeouts must not leave the button stuck on "busy".
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={start}>
        {busy ? "Calling OpenLab…" : children}
      </button>
      {err && (
        <p className="problem" role="alert">
          That didn&apos;t work: {err}
        </p>
      )}
    </>
  );
}
