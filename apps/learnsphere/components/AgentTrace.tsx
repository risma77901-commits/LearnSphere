import type { TraceEvent } from "@/lib/types";

const AGENTS = {
  learnsphere: { label: "LearnSphere", color: "#3b5bdb", role: "coordinator" },
  openlab: { label: "OpenLab", color: "#2b8a3e", role: "content provider" },
  verifylab: { label: "VerifyLab", color: "#ae3ec9", role: "independent evaluator" },
} as const;

const KIND = {
  call: { label: "Call", icon: "→" },
  decision: { label: "Autonomous decision", icon: "◆" },
  verify: { label: "Verification", icon: "✓" },
} as const;

function Agent({ id }: { id: keyof typeof AGENTS }) {
  const a = AGENTS[id];
  return <b style={{ color: a.color }}>{a.label}</b>;
}

/** Agent Activity Trace: timeline of who called whom, why, and what data was shared. */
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
      {events.length === 0 && !pending && <p className="muted">No activity yet.</p>}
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
                <span>{new Date(e.at).toLocaleTimeString("en-GB")}</span>
                {e.durationMs !== undefined && <span>{e.durationMs} ms</span>}
              </div>
              <div className="ev-head">
                {e.kind === "decision" ? (
                  <><Agent id={e.from} /> decides</>
                ) : (
                  <><Agent id={e.from} /> → <Agent id={e.to} /></>
                )}{" "}
                <code>{e.intent}</code>{" "}
                <span className={`badge ${e.status === "ok" ? "ok" : "no"}`}>{e.status === "ok" ? "ok" : "failed"}</span>
                {e.signedBy && <span className="badge sig" title={e.signedBy}>signed</span>}
              </div>
              <div className="ev-reason">{e.reason}</div>
              {e.detail && <pre className="ev-detail">{e.detail}</pre>}
              {(e.sent !== undefined || e.received !== undefined) && (
                <details>
                  <summary>Show exchanged data</summary>
                  {e.sent !== undefined && (
                    <>
                      <div className="muted">Sent to {AGENTS[e.to].label}:</div>
                      <pre>{JSON.stringify(e.sent, null, 2)}</pre>
                    </>
                  )}
                  {e.received !== undefined && (
                    <>
                      <div className="muted">Received:</div>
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
