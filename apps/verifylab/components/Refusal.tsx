"use client";

import type { AgentReply, Competency } from "@learnsphere/protocol/shared";
import { useState } from "react";

/** JSON with short objects and lists kept on one line. */
function pretty(value: object, indent = ""): string {
  const inner = `${indent}  `;
  const lines = Object.entries(value).map(([key, v]) => {
    const flat = JSON.stringify(v, null, 1).replace(/\n\s*/g, " ").replace(/\[ /g, "[").replace(/ \]/g, "]");
    const oneLine = typeof v !== "object" || flat.length < 60;
    return `${inner}"${key}": ${oneLine ? flat : pretty(v, inner)}`;
  });
  return `{\n${lines.join(",\n")}\n${indent}}`;
}

/** Sends VerifyLab a request that breaks its own rule, and shows the real answer. */
export function Refusal({ protocol, competency }: { protocol: string; competency: Competency }) {
  const [reply, setReply] = useState<{ status: number; message: string }>();
  const [busy, setBusy] = useState(false);
  const payload = {
    competency,
    activitySummary: { activityId: "act_demo", level: "initial", topicsCovered: ["Plate boundaries"], statesExplored: ["convergent"], practiceScore: { correct: 2, total: 3 } },
    answerKey: { q1: "nice", q2: "try" }, // Made up: this site has never seen the real one.
  };
  const send = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ protocol, messageId: "msg_demo", from: "learnsphere", to: "verifylab", intent: "assessment.scenarios", reason: "Trying to slip in the answer key.", sentAt: new Date().toISOString(), payload }),
      });
      const body = (await res.json()) as AgentReply;
      let message = body.error?.message ?? "Accepted";
      try {
        message = (JSON.parse(message) as { message: string }[]).map((m) => m.message).join(" ");
      } catch {
        // Already plain text.
      }
      setReply({ status: res.status, message });
    } catch {
      setReply({ status: 0, message: "No answer. Is this page offline?" });
    }
    setBusy(false);
  };
  return (
    <figure className="code refusal">
      <figcaption>What LearnSphere may send, plus one thing it may not</figcaption>
      <pre tabIndex={0}>
        <code>
          {pretty(payload)
            .split("\n")
            .map((line, i) => (
              <span key={i} className={line.includes("answerKey") ? "smuggled" : undefined}>{`${line}\n`}</span>
            ))}
        </code>
      </pre>
      <div className="actions">
        <button type="button" className="btn small" onClick={send} disabled={busy}>
          Send it to VerifyLab
        </button>
        <p role="status">
          {reply && (
            <>
              <b>{reply.status === 400 ? "Refused, HTTP 400." : `HTTP ${reply.status}.`}</b> {reply.message}
            </>
          )}
        </p>
      </div>
    </figure>
  );
}
