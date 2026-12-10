export default function Home() {
  return (
    <main>
      <h1>OpenLab</h1>
      <p className="muted">Learning-material & simulation agent. Students do not use this site directly — LearnSphere calls it.</p>
      <div className="card">
        <ul>
          <li><a href="/.well-known/agent.json">Agent card</a></li>
          <li><a href="/sim">Plate boundary simulation</a></li>
          <li>Agent endpoint: <code>POST /api/agent</code></li>
        </ul>
      </div>
    </main>
  );
}
