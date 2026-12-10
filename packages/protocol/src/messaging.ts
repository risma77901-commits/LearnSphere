import { randomUUID } from "node:crypto";
import { PROTOCOL_VERSION, AGENT_CARD_PATH } from "./constants";
import {
  AgentCard,
  AgentMessage,
  AgentReply,
  IntentSchemas,
  type AgentId,
  type Intent,
  type Signature,
} from "./schemas";
import type { z } from "zod";

type Req<I extends Intent> = z.input<(typeof IntentSchemas)[I]["request"]>;
type Res<I extends Intent> = z.infer<(typeof IntentSchemas)[I]["response"]>;

export function newId(prefix: string) {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

/** Fetch & validate the agent card at a base URL. */
export async function fetchAgentCard(baseUrl: string): Promise<AgentCard> {
  const res = await fetch(new URL(AGENT_CARD_PATH, baseUrl), { cache: "no-store" });
  if (!res.ok) throw new Error(`Agent card ${baseUrl} -> HTTP ${res.status}`);
  return AgentCard.parse(await res.json());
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
  from: AgentId;
  to: AgentId;
  intent: I;
  reason: string;
  payload: Req<I>;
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
  });
  const reply = AgentReply.parse(await res.json());
  if (reply.status !== "ok") {
    throw new Error(`${opts.to} rejected ${opts.intent}: ${reply.error?.code} ${reply.error?.message}`);
  }
  const payload = schemas.response.parse(reply.payload) as Res<I>;
  return { message, reply, payload, signature: reply.signature, durationMs: Date.now() - t0 };
}

/** Receiver-side helper: build a reply. */
export function buildReply(
  from: AgentId,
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

export function buildError(from: AgentId, inReplyTo: string, code: string, message: string): AgentReply {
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
