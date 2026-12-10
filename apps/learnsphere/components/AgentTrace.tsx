import type { TraceEvent } from "@/lib/types";

const AGENTS = {
  learnsphere: { label: "LearnSphere", color: "#3b5bdb", role: "koordinator" },
  openlab: { label: "OpenLab", color: "#2b8a3e", role: "penyedia materi" },
  verifylab: { label: "VerifyLab", color: "#ae3ec9", role: "evaluator independen" },
} as const;

const KIND = {
  call: { label: "Panggilan", icon: "→" },
  decision: { label: "Keputusan otonom", icon: "◆" },
  verify: { label: "Verifikasi", icon: "✓" },
} as const;

function Agent({ id }: { id: keyof typeof AGENTS }) {
  const a = AGENTS[id];
  return <b style={{ color: a.color }}>{a.label}</b>;
}

/** Agent Activity Trace: linimasa siapa memanggil siapa, mengapa, dan data apa yang dibagikan. */
export function AgentTrace({ events, pending }: { events: TraceEvent[]; pending?: string }) {
  return (
    <div className="card trace">
      <h3 style={{ margin: "0 0 4px" }}>Agent Activity Trace</h3>
      <div className="legend">
        {Object.entries(AGENTS).map(([id, a]) => (
          <span key={id} className="chip" style={{ borderColor: a.color, color: a.color }}>
            {a.label} <span className="muted">· {a.role}</span>
          </span>
        ))}
      </div>
      {events.length === 0 && !pending && <p className="muted">Belum ada aktivitas.</p>}
      <ol className="timeline">
        {events.map((e, idx) => {
          const k = KIND[e.kind];
          const latest = idx === events.length - 1;
          return (
            <li
              key={e.id}
              className={`ev ev-${e.kind} ${e.status === "error" ? "ev-error" : ""} ${latest ? "ev-new" : ""}`}
              style={{ ["--dot" as string]: AGENTS[e.to].color }}
            >
              <div className="ev-meta">
                <span className="ev-kind">{k.icon} {k.label}</span>
                <span>{new Date(e.at).toLocaleTimeString("id-ID")}</span>
                {e.durationMs !== undefined && <span>{e.durationMs} ms</span>}
              </div>
              <div className="ev-head">
                {e.kind === "decision" ? (
                  <><Agent id={e.from} /> memutuskan</>
                ) : (
                  <><Agent id={e.from} /> → <Agent id={e.to} /></>
                )}{" "}
                <code>{e.intent}</code>{" "}
                <span className={`badge ${e.status === "ok" ? "ok" : "no"}`}>{e.status === "ok" ? "ok" : "gagal"}</span>
                {e.signedBy && <span className="badge sig" title={e.signedBy}>bertanda tangan</span>}
              </div>
              <div className="ev-reason">{e.reason}</div>
              {e.detail && <pre className="ev-detail">{e.detail}</pre>}
              {(e.sent !== undefined || e.received !== undefined) && (
                <details>
                  <summary>Lihat data yang dipertukarkan</summary>
                  {e.sent !== undefined && (
                    <>
                      <div className="muted">Dikirim ke {AGENTS[e.to].label}:</div>
                      <pre>{JSON.stringify(e.sent, null, 2)}</pre>
                    </>
                  )}
                  {e.received !== undefined && (
                    <>
                      <div className="muted">Diterima:</div>
                      <pre>{JSON.stringify(e.received, null, 2)}</pre>
                    </>
                  )}
                </details>
              )}
            </li>
          );
        })}
        {pending && (
          <li className="ev ev-pending">
            <span className="spinner" /> {pending}
          </li>
        )}
      </ol>
    </div>
  );
}
