import { REPOSITORY_URL, type AgentId } from "@learnsphere/protocol/shared";
import type { ReactNode } from "react";
import { AGENT_NAMES, AgentMark } from "./AgentMark";

export function SiteHeader({ agent, children }: { agent: AgentId; children: ReactNode }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <a className="site-name" href="/">
          <AgentMark agent={agent} size={34} /> {AGENT_NAMES[agent]}
        </a>
        <nav className="site-nav" aria-label="Main">
          {children}
        </nav>
      </div>
    </header>
  );
}

const ROLES: Record<AgentId, string> = { learnsphere: "teaches and keeps the Passport", openlab: "makes the lessons", verifylab: "only grades" };

export function SiteFooter({ agent, urls, files, children }: { agent: AgentId; urls: Record<AgentId, string>; files: { href: string; label: string }[]; children: ReactNode }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="about">
          <h2>{AGENT_NAMES[agent]}</h2>
          {children}
        </div>
        <div>
          <h2>The three sites</h2>
          <ul>
            {(Object.keys(AGENT_NAMES) as AgentId[]).map((id) => (
              <li key={id}>
                <a href={urls[id]}>{AGENT_NAMES[id]}</a> {ROLES[id]}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Files for other agents</h2>
          <ul>
            {files.map((f) => (
              <li key={f.href}>
                <a href={f.href}>{f.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Project</h2>
          <ul>
            <li>
              <a href={REPOSITORY_URL}>Source code</a>
            </li>
            <li>
              <a href="https://cognizant-agenticweb.devpost.com/">Open Agentic Web Challenge</a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
