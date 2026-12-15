import Link from "next/link";

/** Top bar shown on every LearnSphere page. */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand" aria-label="LearnSphere home">
          <span className="brand-mark" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" />
            </svg>
          </span>
          LearnSphere
        </Link>
        <nav className="site-nav">
          <a href="/agent-manifest.json" className="hide-sm">Agent network</a>
          <a href="/.well-known/agent.json" className="hide-sm">Agent card</a>
          <span className="pill-live">Agents online</span>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>LearnSphere · an open agentic website. Your tutor, the lab and the examiner are three independent agents.</span>
      <span>
        <a href="/agent-manifest.json">agent-manifest.json</a> · <a href="/links.json">links.json</a>
      </span>
    </footer>
  );
}
