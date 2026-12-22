"use client";

import { formatDate, statusLabel } from "@learnsphere/ui";
import { useEffect, useState } from "react";
import { readRecent, type RecentSession } from "@/lib/recent";

/** "Pick up where you left off", when this browser has been here before. */
export function RecentSessions() {
  const [recent, setRecent] = useState<RecentSession[]>([]);
  useEffect(() => setRecent(readRecent()), []);
  if (!recent.length) return null;
  return (
    <div className="recent">
      <h3>Pick up where you left off</h3>
      <ul>
        {recent.map((r) => (
          <li key={r.id}>
            <a href={r.status === "mastered" ? `/passport/${r.id}` : `/learn/${r.id}`}>{r.title}</a>
            <span>
              {r.status === "in_progress" ? "In progress" : statusLabel(r.status)}, {formatDate(r.at)}
            </span>
          </li>
        ))}
      </ul>
      <p className="small">This list lives in your browser. We don&apos;t know who you are, and we&apos;re fine with that.</p>
    </div>
  );
}
