"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationInteraction } from "@learnsphere/protocol/shared";
import type { LearningSession } from "@/lib/types";
import { AgentTrace } from "./AgentTrace";
import { Markdown } from "./Markdown";

export function LearnView({ id }: { id: string }) {
  const [s, setS] = useState<LearningSession>();
  const [busy, setBusy] = useState<string>();
  const [err, setErr] = useState<string>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [essays, setEssays] = useState<Record<string, string>>({});
  const [interactions, setInteractions] = useState<SimulationInteraction[]>([]);

  useEffect(() => {
    fetch(`/api/session/${id}`).then((r) => r.json()).then(setS);
  }, [id]);

  // The assistant (public/site-actions.js) runs the same session API as the buttons.
  // It announces work in progress and changes, so this page shows them too.
  useEffect(() => {
    const onBusy = (e: Event) => setBusy((e as CustomEvent<string | null>).detail ?? undefined);
    const onUpdated = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) return;
      fetch(`/api/session/${id}`, { cache: "no-store" }).then((r) => r.json()).then(setS);
    };
    window.addEventListener("learnsphere:busy", onBusy);
    window.addEventListener("learnsphere:session-updated", onUpdated);
    return () => {
      window.removeEventListener("learnsphere:busy", onBusy);
      window.removeEventListener("learnsphere:session-updated", onUpdated);
    };
  }, [id]);

  // New activity (e.g. remedial) or new assessment → clear old inputs.
  const activityId = s?.activity.activityId;
  const assessmentId = s?.assessment?.assessmentId;
  useEffect(() => {
    setAnswers({});
    setInteractions([]);
  }, [activityId]);
  useEffect(() => setEssays({}), [assessmentId]);

  // Scroll the trace to the newest event so the demo moment is always visible.
  const traceRef = useRef<HTMLElement>(null);
  const traceLen = s?.trace.length ?? 0;
  useEffect(() => {
    traceRef.current?.scrollTo({ top: traceRef.current.scrollHeight, behavior: "smooth" });
  }, [traceLen, busy]);

  // Receive simulation interactions from the OpenLab iframe (origin checked!).
  useEffect(() => {
    if (!s) return;
    const origin = new URL(s.activity.simulation.embedUrl).origin;
    const onMsg = (ev: MessageEvent) => {
      if (ev.origin !== origin || ev.data?.type !== "openlab.sim.interaction") return;
      setInteractions((xs) => [...xs, ev.data.data]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [s?.activity.simulation.embedUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Share the simulation interactions with the assistant's submit_practice action.
  useEffect(() => {
    (window as unknown as { __learnsphereInteractions?: SimulationInteraction[] }).__learnsphereInteractions = interactions;
  }, [interactions]);

  async function post(path: string, body: unknown, pending: string) {
    setBusy(pending);
    setErr(undefined);
    const res = await fetch(`/api/session/${id}/${path}`, { method: "POST", body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) setErr(data.error);
    setS(data.session ?? data);
    setBusy(undefined);
  }

  if (!s) return <main>Loading…</main>;
  const p = s.passport;

  return (
    <main className="layout">
      <section>
        <p className="muted">{s.competency.title}</p>
        {p.status !== "in_progress" && (
          <div className="card">
            Passport status: <span className={`badge ${p.status === "mastered" ? "ok" : "no"}`}>{p.status === "mastered" ? "Mastered" : "Not yet mastered"}</span>{" "}
            <a href={`/passport/${s.id}`}>View Learning Passport →</a>
            {p.status === "not_mastered" && s.stage === "practice" && <p className="muted">LearnSphere has automatically requested remedial work from OpenLab. Complete the activity below.</p>}
          </div>
        )}

        {s.stage === "practice" && (
          <>
            <div className="card">
              <span className="badge">from OpenLab · {s.activity.level}</span>
              <h2>{s.activity.title}</h2>
              <Markdown source={s.activity.material} />
            </div>
            <div className="card">
              <p className="muted">{s.activity.simulation.description}</p>
              <iframe src={s.activity.simulation.embedUrl} style={{ width: "100%", height: 520, border: 0 }} title="OpenLab simulation" />
              <p className="muted">Interactions recorded: {interactions.length}</p>
            </div>
            <div className="card" id="practice">
              <h3>Practice</h3>
              {s.activity.practice.map((q) => (
                <div key={q.id} style={{ marginBottom: 12 }}>
                  <div>{q.prompt}</div>
                  {q.choices?.map((c) => (
                    <label key={c} style={{ marginRight: 12 }}>
                      <input type="radio" name={q.id} checked={answers[q.id] === c} onChange={() => setAnswers({ ...answers, [q.id]: c })} /> {c}
                    </label>
                  ))}
                </div>
              ))}
              <button
                className="btn"
                disabled={!!busy}
                onClick={() =>
                  post(
                    "practice",
                    { answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })), interactions },
                    "LearnSphere is asking OpenLab to check the practice, then asking VerifyLab for scenarios…",
                  )
                }
              >
                {busy ? "Working…" : "Submit practice"}
              </button>
            </div>
          </>
        )}

        {s.stage === "assessment" && s.assessment && (
          <>
            {s.practiceResult && (
              <div className="card">
                <b>Practice result (OpenLab):</b> {s.practiceResult.correct}/{s.practiceResult.total}
                <ul>{s.practiceResult.feedback.map((f) => <li key={f.questionId}>{f.correct ? "✓" : "✗"} {f.note}</li>)}</ul>
              </div>
            )}
            <div className="card">
              <span className="badge">from VerifyLab · {s.assessment.rubricId}</span>
              <h2>Transfer assessment</h2>
              {s.assessment.scenarios.map((sc) => (
                <div key={sc.id} style={{ marginBottom: 16 }}>
                  <p><i>{sc.context}</i></p>
                  <p><b>{sc.question}</b></p>
                  <textarea rows={5} value={essays[sc.id] ?? ""} onChange={(e) => setEssays({ ...essays, [sc.id]: e.target.value })} />
                </div>
              ))}
              <button
                className="btn"
                disabled={!!busy}
                onClick={() => post(
                    "assessment",
                    { answers: s.assessment!.scenarios.map((sc) => ({ scenarioId: sc.id, essay: essays[sc.id] || "-" })) },
                    "VerifyLab is grading the essays against the rubric…",
                  )}
              >
                {busy ? "Grading…" : "Submit answers"}
              </button>
            </div>
          </>
        )}

        {s.stage === "done" && (
          <div className="card">
            <h2>Competency mastered 🎉</h2>
            <a className="btn" href={`/passport/${s.id}`} style={{ textDecoration: "none" }}>Open Learning Passport</a>
          </div>
        )}
        {err && <pre>{err}</pre>}
      </section>
      <aside className="sticky" ref={traceRef}>
        <AgentTrace events={s.trace} pending={busy} />
      </aside>
    </main>
  );
}
