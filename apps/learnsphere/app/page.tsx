"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COMPETENCIES } from "@learnsphere/protocol/shared";

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();

  async function start(competencyId: string) {
    setBusy(true);
    setErr(undefined);
    const res = await fetch("/api/session", { method: "POST", body: JSON.stringify({ competencyId }) });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error);
      setBusy(false);
      return;
    }
    router.push(`/learn/${data.id}`);
  }

  return (
    <main>
      <h1>LearnSphere</h1>
      <p className="muted">Pick a competency. LearnSphere will coordinate the content-provider agent and the evaluator agent for you.</p>
      {COMPETENCIES.map((c) => (
        <div key={c.id} className="card">
          <div className="muted">{c.subject}</div>
          <h3>{c.title}</h3>
          <button className="btn" disabled={busy} onClick={() => start(c.id)}>
            {busy ? "Contacting OpenLab…" : "Start learning"}
          </button>
        </div>
      ))}
      {err && <pre>{err}</pre>}
    </main>
  );
}
