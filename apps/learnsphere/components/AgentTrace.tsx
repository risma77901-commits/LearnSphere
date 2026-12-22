import type { AgentId } from "@learnsphere/protocol/shared";
import { AGENT_NAMES, AgentMark } from "@learnsphere/ui";
import type { TraceEvent } from "@/lib/types";

const LANES: AgentId[] = ["learnsphere", "openlab", "verifylab"];

/** What each message means, in the words of someone watching. */
function title(e: TraceEvent): string {
  const level = (e.sent as { level?: string } | undefined)?.level;
  switch (e.intent) {
    case "activity.request":
      return level === "remedial" ? "Asks for a second lesson" : "Asks for a lesson";
    case "practice.submit":
      return "Hands in the practice";
    case "assessment.scenarios":
      return "Asks for new questions";
    case "assessment.grade":
      return "Hands in the answers";
    case "provenance.check":
      return e.status === "ok" ? "Signature checked, result accepted" : "Signature check failed";
    case "decide.remedial":
      return "Decides: one more lesson, aimed at the gaps";
    case "passport.update":
      return "Stamps the Passport: Mastered";
    default:
      return e.intent;
  }
}

const seconds = (ms: number) => (ms < 950 ? `${Math.max(0.01, ms / 1000).toFixed(2)} s` : `${(ms / 1000).toFixed(1)} s`);

/**
 * Agent Activity Trace, drawn as a sequence diagram: one lifeline per site, one row per event.
 * A row opens to show why it happened and exactly what was sent and received.
 */
export function AgentTrace({ events, pending }: { events: TraceEvent[]; pending?: string }) {
  return (
    <div className="trace">
      <div className="trace-lanes" aria-hidden>
        {LANES.map((id) => (
          <span key={id} className={id}>
            <AgentMark agent={id} size={26} /> {AGENT_NAMES[id]}
          </span>
        ))}
      </div>
      {events.length === 0 && !pending && <p className="trace-empty">Nothing yet. Every call between the sites will show up here.</p>}
      <ol className="trace-rows">
        {events.map((e) => {
          const failed = e.status === "error";
          return (
            <li key={e.id} className={`ev ${e.kind} to-${e.to}${failed ? " failed" : ""}`}>
              <details>
                <summary>
                  <span className="ev-title">
                    <span className="sr-only">
                      {AGENT_NAMES[e.from]}
                      {e.kind === "call" ? ` to ${AGENT_NAMES[e.to]}` : ""}:{" "}
                    </span>
                    {title(e)}
                  </span>
                  {e.kind === "call" && (
                    <>
                      <i className="arrow out" />
                      <span className="ev-reply">
                        {failed ? "No usable answer" : `${e.signedBy ? "Signed reply" : "Reply"}${e.durationMs === undefined ? "" : `, ${seconds(e.durationMs)}`}`}
                      </span>
                      <i className="arrow back" />
                    </>
                  )}
                </summary>
                <div className="ev-more">
                  <p>{e.reason}</p>
                  <p className="small muted">
                    <code>{e.intent}</code> at {new Date(e.at).toISOString().slice(11, 19)} UTC
                    {e.signedBy && (
                      <>
                        , signed with <code>{e.signedBy}</code>
                      </>
                    )}
                  </p>
                  {e.detail && <pre tabIndex={0}>{e.detail}</pre>}
                  {e.sent !== undefined && (
                    <>
                      <h4>Sent to {AGENT_NAMES[e.to]}</h4>
                      <pre tabIndex={0}>{JSON.stringify(e.sent, null, 2)}</pre>
                    </>
                  )}
                  {e.received !== undefined && (
                    <>
                      <h4>Received</h4>
                      <pre tabIndex={0}>{JSON.stringify(e.received, null, 2)}</pre>
                    </>
                  )}
                </div>
              </details>
            </li>
          );
        })}
        {pending && (
          <li className="ev pending" role="status">
            <span className="ev-title">
              <i className="spinner" /> {pending}
            </span>
          </li>
        )}
      </ol>
    </div>
  );
}
