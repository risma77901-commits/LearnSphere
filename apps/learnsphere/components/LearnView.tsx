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

  // Aktivitas baru (mis. remedial) atau asesmen baru → kosongkan isian lama.
  const activityId = s?.activity.activityId;
  const assessmentId = s?.assessment?.assessmentId;
  useEffect(() => {
    setAnswers({});
    setInteractions([]);
  }, [activityId]);
  useEffect(() => setEssays({}), [assessmentId]);

  // Gulir trace ke kejadian terbaru agar momen demo selalu terlihat.
  const traceRef = useRef<HTMLElement>(null);
  const traceLen = s?.trace.length ?? 0;
  useEffect(() => {
    traceRef.current?.scrollTo({ top: traceRef.current.scrollHeight, behavior: "smooth" });
  }, [traceLen, busy]);

  // Terima interaksi simulasi dari iframe OpenLab (cek origin!).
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

  async function post(path: string, body: unknown, pending: string) {
    setBusy(pending);
    setErr(undefined);
    const res = await fetch(`/api/session/${id}/${path}`, { method: "POST", body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) setErr(data.error);
    setS(data.session ?? data);
    setBusy(undefined);
  }

  if (!s) return <main>Memuat…</main>;
  const p = s.passport;

  return (
    <main className="layout">
      <section>
        <p className="muted">{s.competency.title}</p>
        {p.status !== "in_progress" && (
          <div className="card">
            Status Passport: <span className={`badge ${p.status === "mastered" ? "ok" : "no"}`}>{p.status === "mastered" ? "Mastered" : "Belum tuntas"}</span>{" "}
            <a href={`/passport/${s.id}`}>Lihat Learning Passport →</a>
            {p.status === "not_mastered" && s.stage === "practice" && <p className="muted">LearnSphere sudah otomatis meminta remedial dari OpenLab. Kerjakan aktivitas di bawah.</p>}
          </div>
        )}

        {s.stage === "practice" && (
          <>
            <div className="card">
              <span className="badge">dari OpenLab · {s.activity.level}</span>
              <h2>{s.activity.title}</h2>
              <Markdown source={s.activity.material} />
            </div>
            <div className="card">
              <p className="muted">{s.activity.simulation.description}</p>
              <iframe src={s.activity.simulation.embedUrl} style={{ width: "100%", height: 520, border: 0 }} title="Simulasi OpenLab" />
              <p className="muted">Interaksi tercatat: {interactions.length}</p>
            </div>
            <div className="card" id="practice">
              <h3>Latihan</h3>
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
                    "LearnSphere meminta OpenLab menilai latihan, lalu meminta VerifyLab menyiapkan skenario…",
                  )
                }
              >
                {busy ? "Memproses…" : "Kirim latihan"}
              </button>
            </div>
          </>
        )}

        {s.stage === "assessment" && s.assessment && (
          <>
            {s.practiceResult && (
              <div className="card">
                <b>Hasil latihan (OpenLab):</b> {s.practiceResult.correct}/{s.practiceResult.total}
                <ul>{s.practiceResult.feedback.map((f) => <li key={f.questionId}>{f.correct ? "✓" : "✗"} {f.note}</li>)}</ul>
              </div>
            )}
            <div className="card">
              <span className="badge">dari VerifyLab · {s.assessment.rubricId}</span>
              <h2>Asesmen transfer</h2>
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
                    "VerifyLab sedang menilai esai dengan rubrik…",
                  )}
              >
                {busy ? "Menilai…" : "Kirim jawaban"}
              </button>
            </div>
          </>
        )}

        {s.stage === "done" && (
          <div className="card">
            <h2>Kompetensi tuntas 🎉</h2>
            <a className="btn" href={`/passport/${s.id}`} style={{ textDecoration: "none" }}>Buka Learning Passport</a>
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
