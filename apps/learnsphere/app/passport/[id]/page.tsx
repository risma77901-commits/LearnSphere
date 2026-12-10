import { notFound } from "next/navigation";
import { getSession } from "@/lib/store";
import { AgentTrace } from "@/components/AgentTrace";

export const dynamic = "force-dynamic";

/** Learning Passport: a one-page record of competency evidence. */
export default async function PassportPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSession((await params).id);
  if (!s) notFound();
  const p = s.passport;
  const r = p.result;

  return (
    <main>
      <h1>Learning Passport</h1>
      <div className="card">
        <div className="muted">Competency</div>
        <h2 style={{ marginTop: 0 }}>{p.competency.title}</h2>
        <span className={`badge ${p.status === "mastered" ? "ok" : "no"}`}>
          {p.status === "mastered" ? "Mastered" : p.status === "not_mastered" ? "Not yet mastered" : "In progress"}
        </span>
        {p.remedialActivityId && p.status === "not_mastered" && <span className="muted"> · remedial in progress ({p.remedialActivityId})</span>}
      </div>

      {r && (
        <div className="card">
          <h3>Assessor</h3>
          <p>
            <a href={`${r.assessor.url}/.well-known/agent.json`}>VerifyLab</a> · {new Date(r.issuedAt).toLocaleString("en-GB")} · score {r.score}/{r.maxScore} (threshold {r.threshold}) · graded by: <code>{r.gradedBy}</code>
          </p>
          <h3>Rubric · {r.rubricId}</h3>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {r.rubric.map((c) => (
                <tr key={c.criterion} style={{ borderTop: "1px solid var(--line)" }}>
                  <td>{c.criterion}</td>
                  <td>{c.points}/{c.maxPoints}</td>
                  <td className="muted">{c.reasoning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p><b>Reasoning:</b> {r.reasoning}</p>
          {r.gaps.length > 0 && <p><b>Gaps:</b> {r.gaps.join("; ")}</p>}
        </div>
      )}

      {p.provenance && (
        <div className="card">
          <h3>Provenance</h3>
          <span className={`badge ${p.provenance.verified ? "ok" : "no"}`}>{p.provenance.verified ? "Verified" : "Verification failed"}</span>
          <ul>{p.provenance.checks.map((c) => <li key={c.name}>{c.ok ? "✓" : "✗"} {c.name}</li>)}</ul>
          <pre>{JSON.stringify(p.signature, null, 2)}</pre>
        </div>
      )}

      <div className="card">
        <h3>Evidence</h3>
        <ul>{p.evidence.map((e, i) => <li key={i}><a href={e.href}>{e.label}</a></li>)}</ul>
      </div>

      <AgentTrace events={s.trace} />
    </main>
  );
}
