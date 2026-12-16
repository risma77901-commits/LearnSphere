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
    try {
      const res = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ competencyId }) });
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
    <main>
      <section className="hero">
        <span className="hero-kicker">✦ Open Agentic Web · three agents, one learner</span>
        <h1>
          Learn with AI agents <span className="grad">you can actually audit</span>
        </h1>
        <p className="hero-sub">
          LearnSphere is your tutor agent. It fetches lessons from an independent lab, gets you graded by an independent examiner, and shows every
          call, decision and signature along the way.
        </p>
      </section>

      <div className="agents">
        {AGENTS.map((a) => (
          <div key={a.name} className="agent-card" style={{ ["--c" as string]: a.color }}>
            <div className="agent-icon" aria-hidden>{a.icon}</div>
            <h3>{a.name}</h3>
            <div className="agent-role">{a.role}</div>
            <p>{a.text}</p>
          </div>
        ))}
      </div>

      <h2 className="section-title">Pick a competency</h2>
      {COMPETENCIES.map((c) => (
        <div key={c.id} className="card course">
          <div>
            <p className="eyebrow">{c.subject}</p>
            <h2>{c.title}</h2>
            <div className="course-meta">
              <span className="badge src-openlab">Lesson + simulation by OpenLab</span>
              <span className="badge src-verifylab">Signed assessment by VerifyLab</span>
            </div>
          </div>
          <button className="btn btn-lg" disabled={busy} onClick={() => start(c.id)}>
            {busy ? "Contacting OpenLab…" : "Start learning →"}
          </button>
        </div>
      ))}
      {err && <pre>{err}</pre>}

      <h2 className="section-title">How it works</h2>
      <div className="steps">
        <div className="step"><b>Learn</b>OpenLab sends the lesson and an interactive simulation.</div>
        <div className="step"><b>Practice</b>OpenLab checks your answers with its own answer key.</div>
        <div className="step"><b>Prove it</b>VerifyLab writes new scenarios and grades your essays on a public rubric.</div>
        <div className="step"><b>Passport</b>LearnSphere verifies VerifyLab&apos;s signature, then records your mastery.</div>
      </div>
    </main>
  );
}

const AGENTS = [
  { name: "LearnSphere", role: "Your tutor · coordinator", color: "#3b5bdb", icon: "🧭", text: "Plans your path, talks to the other agents for you, and decides on remedial work by itself." },
  { name: "OpenLab", role: "Content provider", color: "#2b8a3e", icon: "🧪", text: "Owns the learning material, the plate-tectonics simulation and the practice answer keys." },
  { name: "VerifyLab", role: "Independent examiner", color: "#ae3ec9", icon: "🛡️", text: "Grades transfer questions against a public rubric and signs every result with Ed25519." },
];
