export default function Home() {
  return (
    <main>
      <h1>OpenLab</h1>
      <p className="muted">Agent penyedia materi & simulasi. Siswa tidak memakai situs ini secara langsung — LearnSphere yang memanggilnya.</p>
      <div className="card">
        <ul>
          <li><a href="/.well-known/agent.json">Agent card</a></li>
          <li><a href="/sim">Simulasi batas lempeng</a></li>
          <li>Endpoint agent: <code>POST /api/agent</code></li>
        </ul>
      </div>
    </main>
  );
}
