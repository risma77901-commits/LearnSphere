"use client";

import { AGENT_NAMES } from "@learnsphere/ui";
import type { AgentId } from "@learnsphere/protocol/shared";
import { useEffect, useState } from "react";

/** "3 of 3 agents online", from a real check that the server makes about once a minute. */
export function SiteStatus() {
  const [status, setStatus] = useState<Record<AgentId, boolean>>();
  useEffect(() => {
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : undefined))
      .then(setStatus)
      .catch(() => {});
  }, []);
  if (!status) return null;
  const all = Object.keys(status) as AgentId[];
  const down = all.filter((id) => !status[id]);
  return (
    <span className="site-status" data-ok={down.length === 0} title={down.length ? `Not answering: ${down.map((id) => AGENT_NAMES[id]).join(", ")}` : undefined}>
      <span className="wide-only">
        {all.length - down.length} of {all.length} agents online
      </span>
      <span className="narrow-only">
        {all.length - down.length}/{all.length} online
      </span>
    </span>
  );
}
