export default function Home() {
  return (
    <main className="peer">
      <div className="peer-top">
        <span className="peer-mark" aria-hidden>🧪</span> OpenLab
        <span className="peer-tag">Content provider agent</span>
      </div>
      <section className="peer-hero">
        <p className="eyebrow">Part of the LearnSphere agent network</p>
        <h1>Learning material &amp; simulations, served to agents</h1>
        <p>Students do not use this site directly. LearnSphere&apos;s tutor agent calls OpenLab for lessons, the plate-tectonics simulation and practice checks.</p>
      </section>
      <div className="peer-grid">
        <div className="card">
          <h3>Try it</h3>
          <ul className="link-list">
            <li><a href="/sim">Plate boundary simulation →</a><div className="muted">The interactive model LearnSphere embeds.</div></li>
          </ul>
        </div>
        <div className="card">
          <h3>For agents</h3>
          <ul className="link-list">
            <li><a href="/.well-known/agent.json">Agent card</a></li>
            <li><a href="/agent-manifest.json">Agent manifest</a></li>
            <li>Agent endpoint: <code>POST /api/agent</code></li>
          </ul>
        </div>
      </div>
    </main>
  );
}
