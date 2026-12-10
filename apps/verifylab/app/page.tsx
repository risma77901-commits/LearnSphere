import { CRITERIA, RUBRIC_ID, THRESHOLD } from "@/lib/rubric";

export default function Home() {
  return (
    <main>
      <h1>VerifyLab</h1>
      <p className="muted">Agent evaluator independen. Dipanggil oleh LearnSphere, bukan oleh siswa secara langsung.</p>
      <div className="card">
        <h3>Rubrik publik · {RUBRIC_ID}</h3>
        <ul>{CRITERIA.map((c) => <li key={c.id}>{c.criterion} (maks {c.maxPoints})</li>)}</ul>
        <p className="muted">Ambang tuntas: {Math.round(THRESHOLD * 100)}% dari skor maksimum.</p>
      </div>
      <div className="card">
        <ul>
          <li><a href="/.well-known/agent.json">Agent card</a> (memuat kunci publik untuk verifikasi tanda tangan)</li>
          <li>Endpoint agent: <code>POST /api/agent</code></li>
        </ul>
      </div>
    </main>
  );
}
