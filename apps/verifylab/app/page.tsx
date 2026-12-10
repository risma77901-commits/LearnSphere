import { CRITERIA, RUBRIC_ID, THRESHOLD } from "@/lib/rubric";

export default function Home() {
  return (
    <main>
      <h1>VerifyLab</h1>
      <p className="muted">Independent evaluator agent. Called by LearnSphere, not by students directly.</p>
      <div className="card">
        <h3>Public rubric · {RUBRIC_ID}</h3>
        <ul>{CRITERIA.map((c) => <li key={c.id}>{c.criterion} (max {c.maxPoints})</li>)}</ul>
        <p className="muted">Mastery threshold: {Math.round(THRESHOLD * 100)}% of the maximum score.</p>
      </div>
      <div className="card">
        <ul>
          <li><a href="/.well-known/agent.json">Agent card</a> (contains the public key for signature verification)</li>
          <li>Agent endpoint: <code>POST /api/agent</code></li>
        </ul>
      </div>
    </main>
  );
}
