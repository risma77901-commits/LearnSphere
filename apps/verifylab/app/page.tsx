import { CRITERIA, RUBRIC_ID, THRESHOLD } from "@/lib/rubric";

export default function Home() {
  return (
    <main className="peer">
      <div className="peer-top">
        <span className="peer-mark" aria-hidden>🛡️</span> VerifyLab
        <span className="peer-tag">Independent evaluator agent</span>
      </div>
      <section className="peer-hero">
        <p className="eyebrow">Part of the LearnSphere agent network</p>
        <h1>Independent grading, cryptographically signed</h1>
        <p>LearnSphere calls VerifyLab, not students directly. Every result is graded on a public rubric and signed with Ed25519, so anyone can check it.</p>
      </section>
      <div className="peer-grid">
        <div className="card">
          <h3>Public rubric</h3>
          <p className="muted" style={{ marginTop: -4 }}><code>{RUBRIC_ID}</code></p>
          {CRITERIA.map((c) => (
            <div key={c.id} className="crit">
              <span>{c.criterion}</span>
              <b>max {c.maxPoints}</b>
            </div>
          ))}
          <div className="threshold">Mastery threshold: <b>{Math.round(THRESHOLD * 100)}%</b> of the maximum score.</div>
        </div>
        <div className="card">
          <h3>For agents</h3>
          <ul className="link-list">
            <li><a href="/.well-known/agent.json">Agent card</a><div className="muted">Contains the public key for signature verification.</div></li>
            <li><a href="/agent-manifest.json">Agent manifest</a></li>
            <li>Agent endpoint: <code>POST /api/agent</code></li>
          </ul>
        </div>
      </div>
    </main>
  );
}
