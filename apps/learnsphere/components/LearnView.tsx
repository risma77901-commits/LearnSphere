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

  if (!s) return <main><p className="muted">Loading your session…</p></main>;
  const p = s.passport;
  const stages = ["practice", "assessment", "done"] as const;
  const at = stages.indexOf(s.stage);
  const stepClass = (i: number) => (i < at ? "done" : i === at ? "active" : "");

  return (
    <main className="layout">
      <section>
        <div className="page-head">
          <p className="eyebrow">Your learning session</p>
          <h1>{s.competency.title}</h1>
          <ol className="stepper" aria-label="Progress">
            <li className={stepClass(0)}><span>{at > 0 ? "✓" : "1"}</span>Learn &amp; practice</li>
            <li className={stepClass(1)}><span>{at > 1 ? "✓" : "2"}</span>Transfer assessment</li>
            <li className={stepClass(2)}><span>3</span>Learning Passport</li>
          </ol>
        </div>

        {p.status !== "in_progress" && (
          <div className={`card status-banner ${p.status === "mastered" ? "yes" : "not"}`}>
            <span>Passport status</span>
            <span className={`badge badge-lg ${p.status === "mastered" ? "ok" : "no"}`}>{p.status === "mastered" ? "Mastered" : "Not yet mastered"}</span>
            <a href={`/passport/${s.id}`} style={{ marginLeft: "auto" }}>View Learning Passport →</a>
            {p.status === "not_mastered" && s.stage === "practice" && (
              <p className="muted" style={{ flexBasis: "100%", margin: 0 }}>
                LearnSphere has automatically requested remedial work from OpenLab. Complete the activity below.
              </p>
            )}
          </div>
        )}

        {s.stage === "practice" && (
          <>
            <div className="card">
              <span className="badge src-openlab">from OpenLab · {s.activity.level}</span>
              <h2>{s.activity.title}</h2>
              <div className="material">
                <Markdown source={s.activity.material} />
              </div>
            </div>
            <div className="card">
              <p className="eyebrow">Interactive simulation · OpenLab</p>
              <p className="muted" style={{ marginTop: 0 }}>{s.activity.simulation.description}</p>
              <iframe src={s.activity.simulation.embedUrl} className="sim-frame" title="OpenLab simulation" />
              <div className="counter">Interactions recorded: <b>{interactions.length}</b></div>
            </div>
            <div className="card" id="practice">
              <p className="eyebrow">Checked by OpenLab</p>
              <h2>Practice</h2>
              {s.activity.practice.map((q, n) => (
                <div key={q.id} className="q">
                  <div className="q-prompt"><span className="q-num">{n + 1}.</span>{q.prompt}</div>
                  <div className="choices">
                    {q.choices?.map((c) => (
                      <label key={c} className="choice">
                        <input type="radio" name={q.id} checked={answers[q.id] === c} onChange={() => setAnswers({ ...answers, [q.id]: c })} /> {c}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div className="actions">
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
                  {busy ? "Working…" : "Submit practice →"}
                </button>
                <span className="muted" style={{ fontSize: 13 }}>{Object.keys(answers).length}/{s.activity.practice.length} answered</span>
              </div>
            </div>
          </>
        )}

        {s.stage === "assessment" && s.assessment && (
          <>
            {s.practiceResult && (
              <div className="card">
                <p className="eyebrow">Practice result · OpenLab</p>
                <h3 style={{ margin: 0 }}>{s.practiceResult.correct}/{s.practiceResult.total} correct</h3>
                <ul className="result-list">
                  {s.practiceResult.feedback.map((f) => (
                    <li key={f.questionId}>
                      <span className={`mark ${f.correct ? "y" : "n"}`}>{f.correct ? "✓" : "✗"}</span> {f.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="card">
              <span className="badge src-verifylab">from VerifyLab · {s.assessment.rubricId}</span>
              <h2>Transfer assessment</h2>
              <p className="muted" style={{ marginTop: 0 }}>New situations you have not seen yet. Explain your reasoning in your own words.</p>
              {s.assessment.scenarios.map((sc, n) => (
                <div key={sc.id} className="scenario">
                  <p className="eyebrow">Scenario {n + 1}</p>
                  <p className="scenario-context">{sc.context}</p>
                  <p className="scenario-q">{sc.question}</p>
                  <textarea rows={5} placeholder="Write your answer…" value={essays[sc.id] ?? ""} onChange={(e) => setEssays({ ...essays, [sc.id]: e.target.value })} />
                </div>
              ))}
              <div className="actions">
                <button
                  className="btn"
                  disabled={!!busy}
                  onClick={() => post(
                      "assessment",
                      { answers: s.assessment!.scenarios.map((sc) => ({ scenarioId: sc.id, essay: essays[sc.id] || "-" })) },
                      "VerifyLab is grading the essays against the rubric…",
                    )}
                >
                  {busy ? "Grading…" : "Submit answers →"}
                </button>
              </div>
            </div>
          </>
        )}

        {s.stage === "done" && (
          <div className="card celebrate">
            <div className="big">🎉</div>
            <h2>Competency mastered</h2>
            <p className="muted">VerifyLab signed the result and LearnSphere verified the signature.</p>
            <a className="btn btn-lg" href={`/passport/${s.id}`}>Open Learning Passport →</a>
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
