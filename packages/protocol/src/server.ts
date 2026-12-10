import { AgentMessage, IntentSchemas, type AgentId, type Intent } from "./schemas";
import { buildError, buildReply } from "./messaging";
import { signPayload, type AgentKeys } from "./signing";
import type { z } from "zod";

type Handlers = {
  [I in Intent]?: (
    payload: z.infer<(typeof IntentSchemas)[I]["request"]>,
    msg: AgentMessage,
  ) => Promise<unknown> | unknown;
};

/**
 * Router generik untuk endpoint agent (POST /api/agent).
 * Memvalidasi envelope + payload, memanggil handler, menandatangani payload balasan.
 */
export async function handleAgentRequest(
  req: Request,
  self: AgentId,
  keys: AgentKeys,
  handlers: Handlers,
): Promise<Response> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json(buildError(self, "unknown", "bad_json", "Body bukan JSON"), { status: 400 });
  }
  const parsed = AgentMessage.safeParse(raw);
  if (!parsed.success) {
    return Response.json(buildError(self, "unknown", "bad_envelope", parsed.error.message), { status: 400 });
  }
  const msg = parsed.data;
  if (msg.to !== self) {
    return Response.json(buildError(self, msg.messageId, "wrong_recipient", `Pesan untuk ${msg.to}`), { status: 400 });
  }
  const handler = handlers[msg.intent] as ((p: unknown, m: AgentMessage) => unknown) | undefined;
  if (!handler) {
    return Response.json(buildError(self, msg.messageId, "unsupported_intent", msg.intent), { status: 400 });
  }
  const payload = IntentSchemas[msg.intent].request.safeParse(msg.payload);
  if (!payload.success) {
    return Response.json(buildError(self, msg.messageId, "bad_payload", payload.error.message), { status: 400 });
  }
  try {
    const out = await handler(payload.data, msg);
    return Response.json(buildReply(self, msg.messageId, out, signPayload(out, keys)));
  } catch (e) {
    return Response.json(buildError(self, msg.messageId, "handler_error", String(e)), { status: 500 });
  }
}
