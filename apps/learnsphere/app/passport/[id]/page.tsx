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

  const statusLabel = p.status === "mastered" ? "Mastered" : p.status === "not_mastered" ? "Not yet mastered" : "In progress";
  const pct = r ? Math.round((r.score / r.maxScore) * 100) : undefined;

  return (
    <main>
      <section className="passport-hero">
        <p className="eyebrow">Learning Passport</p>
        <h1>{p.competency.title}</h1>
        <p className="comp">Competency evidence issued by an independent examiner and verified by LearnSphere.</p>
        <span className={`badge ${p.status === "mastered" ? "ok" : "no"}`}>{statusLabel}</span>
        {p.remedialActivityId && p.status === "not_mastered" && <span className="muted"> · remedial in progress ({p.remedialActivityId})</span>}
        {p.provenance?.verified && <div className="seal">Signature<br />verified</div>}
      </section>

      {r && (
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Score</div>
            <div className="stat-value">
              {r.score}/{r.maxScore} <small>{pct}%</small>
            </div>
            <div className="bar"><span style={{ width: `${pct}%` }} /></div>
          </div>
          <div className="stat">
            <div className="stat-label">Mastery threshold</div>
            <div className="stat-value">{r.threshold}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Assessor</div>
            <div className="stat-value"><a href={`${r.assessor.url}/.well-known/agent.json`}>VerifyLab</a></div>
          </div>
          <div className="stat">
            <div className="stat-label">Issued</div>
            <div className="stat-value" style={{ fontSize: 16 }}>{new Date(r.issuedAt).toLocaleString("en-GB")}</div>
          </div>
        </div>
      )}

      {r && (
        <div className="card">
          <p className="eyebrow">Rubric · {r.rubricId}</p>
          <h2>How VerifyLab graded it</h2>
          <p className="muted" style={{ marginTop: 0 }}>Graded by <code>{r.gradedBy}</code></p>
          <table className="rubric">
            <tbody>
              {r.rubric.map((c) => (
                <tr key={c.criterion}>
                  <td className="crit">{c.criterion}</td>
                  <td className="pts">
                    <b>{c.points}/{c.maxPoints}</b>
                    <div className="bar"><span style={{ width: `${(c.points / c.maxPoints) * 100}%` }} /></div>
                  </td>
                  <td className="muted">{c.reasoning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p><b>Reasoning:</b> {r.reasoning}</p>
          {r.gaps.length > 0 && <p><b>Gaps:</b> {r.gaps.join("; ")}</p>}
        </div>
      )}

      <div className="grid-2">
        {p.provenance && (
          <div className="card">
            <p className="eyebrow">Provenance</p>
            <h2 style={{ display: "flex", alignItems: "center", gap: 10 }}>
              Signature check{" "}
              <span className={`badge badge-lg ${p.provenance.verified ? "ok" : "no"}`}>{p.provenance.verified ? "Verified" : "Verification failed"}</span>
            </h2>
            <ul className="checks">
              {p.provenance.checks.map((c) => (
                <li key={c.name}>
                  <span className={`mark ${c.ok ? "y" : "n"}`}>{c.ok ? "✓" : "✗"}</span> {c.name}
                </li>
              ))}
            </ul>
            <details>
              <summary>Show Ed25519 signature</summary>
              <pre>{JSON.stringify(p.signature, null, 2)}</pre>
            </details>
          </div>
        )}

        <div className="card">
          <p className="eyebrow">Evidence</p>
          <h2>What this is based on</h2>
          <ul className="evidence">
            {p.evidence.map((e, i) => (
              <li key={i}>
                <a href={e.href}>
                  {e.label} <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <AgentTrace events={s.trace} />
    </main>
  );
}
