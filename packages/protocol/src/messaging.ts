import { randomUUID } from "node:crypto";
import { PROTOCOL_VERSION, AGENT_CARD_PATH } from "./constants";
import {
  AgentCard,
  AgentMessage,
  AgentReply,
  IntentSchemas,
  type PeerId,
  type Intent,
  type Signature,
} from "./schemas";
import type { z } from "zod";

type Req<I extends Intent> = z.input<(typeof IntentSchemas)[I]["request"]>;
type Res<I extends Intent> = z.infer<(typeof IntentSchemas)[I]["response"]>;

export function newId(prefix: string) {
  // 64 random bits: the link to a session is the only thing that protects it.
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

/** An error in words: schema errors as "field: problem". */
export function inWords(e: unknown): string {
  const issues = (e as { issues?: { path: PropertyKey[]; message: string }[] } | null)?.issues;
  if (issues) return issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join("; ");
  return e instanceof Error ? e.message : String(e);
}

/** Fetch & validate the agent card at a base URL. */
export async function fetchAgentCard(baseUrl: string): Promise<AgentCard> {
  const res = await fetch(new URL(AGENT_CARD_PATH, baseUrl), { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Agent card ${baseUrl} -> HTTP ${res.status}`);
  const card: unknown = await res.json();
  // Sites that work together are never updated in the same second.
  const theirs = (card as { protocol?: unknown } | null)?.protocol;
  if (typeof theirs === "string" && theirs !== PROTOCOL_VERSION) throw new Error(`${new URL(baseUrl).host} speaks ${theirs}, this site speaks ${PROTOCOL_VERSION}`);
  return AgentCard.parse(card);
}

export interface SendResult<I extends Intent> {
  message: AgentMessage;
  reply: AgentReply;
  payload: Res<I>;
  signature?: Signature;
  durationMs: number;
}

/** Send an AgentMessage to another agent and validate the reply for the intent. */
export async function sendAgentMessage<I extends Intent>(opts: {
  endpoint: string;
  from: PeerId;
  to: PeerId;
  intent: I;
  reason: string;
  payload: Req<I>;
  /** Give up after this long, so the caller can still answer before its own time limit. */
  timeoutMs?: number;
}): Promise<SendResult<I>> {
  const schemas = IntentSchemas[opts.intent];
  const message: AgentMessage = {
    protocol: PROTOCOL_VERSION,
    messageId: newId("msg"),
    from: opts.from,
    to: opts.to,
    intent: opts.intent,
    reason: opts.reason,
    sentAt: new Date().toISOString(),
    payload: schemas.request.parse(opts.payload),
  };
  const t0 = Date.now();
  const res = await fetch(opts.endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(message),
    cache: "no-store",
    signal: AbortSignal.timeout(opts.timeoutMs ?? 50_000),
  });
  // A platform error page (such as a 504 timeout) is not an AgentReply: say what happened.
  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`${opts.to} answered ${opts.intent} with HTTP ${res.status} and no agent reply: ${text.slice(0, 120)}`);
  }
  const reply = AgentReply.parse(body);
  if (reply.status !== "ok") {
    throw new Error(`${opts.to} rejected ${opts.intent}: ${reply.error?.code} ${reply.error?.message}`);
  }
  const payload = schemas.response.parse(reply.payload) as Res<I>;
  return { message, reply, payload, signature: reply.signature, durationMs: Date.now() - t0 };
}

/** Receiver-side helper: build a reply. */
export function buildReply(
  from: PeerId,
  inReplyTo: string,
  payload: unknown,
  signature?: Signature,
): AgentReply {
  return {
    protocol: PROTOCOL_VERSION,
    messageId: newId("msg"),
    inReplyTo,
    from,
    status: "ok",
    sentAt: new Date().toISOString(),
    payload,
    signature,
  };
}

export function buildError(from: PeerId, inReplyTo: string, code: string, message: string): AgentReply {
  return {
    protocol: PROTOCOL_VERSION,
    messageId: newId("msg"),
    inReplyTo,
    from,
    status: "error",
    sentAt: new Date().toISOString(),
    payload: null,
    error: { code, message },
  };
}
