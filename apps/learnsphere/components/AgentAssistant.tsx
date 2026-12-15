"use client";

import { useEffect, useState } from "react";

/**
 * The open-agentic-web assistant: a side drawer that hosts the browser runtime.
 *
 * React renders the mount markup once and never re-renders its children, so the runtime
 * (public/runtime, booted by public/site.js) owns everything inside #agent-app. The
 * drawer stays mounted across client-side navigation, so the chat survives page changes.
 */
export function AgentAssistant({ name, intro }: { name: string; intro: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Load the runtime from the site's public files. webpackIgnore keeps Next from bundling it.
    import(/* webpackIgnore: true */ `${location.origin}/site.js`).catch((e) => console.error("Assistant failed to load", e));
  }, []);

  useEffect(() => {
    document.body.classList.toggle("assistant-open", open);
  }, [open]);

  return (
    <>
      {!open && (
        <button className="assistant-launcher" onClick={() => setOpen(true)} aria-controls="assistant">
          🤖 Ask {name}
        </button>
      )}
      <section id="assistant" className={`assistant${open ? " open" : ""}`} aria-labelledby="assistant-heading" aria-hidden={!open}>
        <div className="assistant-top">
          <h2 id="assistant-heading">Ask {name}</h2>
          <button className="assistant-close" onClick={() => setOpen(false)} aria-label="Close assistant">
            ✕
          </button>
        </div>
        <p>{intro}</p>
        <p className="assistant-note">
          The agents run in your browser. Your messages and the data they read go to the LLM provider in ⚙ AI model settings. You confirm anything that
          cannot be undone, and every other website is contacted only after you agree.
        </p>
        <p id="assistant-status" role="status">
          Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.
        </p>
        <div id="agent-app" suppressHydrationWarning>
          <div data-ns-slot="header"></div>
          <div className="assistant-tools">
            <details className="assistant-agents">
              <summary>🧭 Agents working for you</summary>
              <div data-ns-slot="agents"></div>
            </details>
            <details className="assistant-settings">
              <summary>⚙ AI model settings</summary>
              <div data-ns-slot="settings"></div>
            </details>
          </div>
          <div data-ns-slot="chat"></div>
        </div>
      </section>
    </>
  );
}
