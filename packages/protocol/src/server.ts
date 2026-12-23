import { AgentMessage, IntentSchemas, type Intent, type PeerId } from "./schemas";
import { buildError, buildReply, inWords } from "./messaging";
import { signPayload, type AgentKeys } from "./signing";
import type { z } from "zod";

type Handlers = {
  [I in Intent]?: (
    payload: z.infer<(typeof IntentSchemas)[I]["request"]>,
    msg: AgentMessage,
  ) => Promise<unknown> | unknown;
};

/**
 * Generic router for an agent endpoint (POST /api/agent).
 * Validates envelope + payload, calls the handler, signs the reply payload.
 */
export async function handleAgentRequest(
  req: Request,
  self: PeerId,
  keys: AgentKeys,
  handlers: Handlers,
): Promise<Response> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json(buildError(self, "unknown", "bad_json", "Body is not JSON"), { status: 400 });
  }
  const parsed = AgentMessage.safeParse(raw);
  if (!parsed.success) {
    return Response.json(buildError(self, "unknown", "bad_envelope", inWords(parsed.error)), { status: 400 });
  }
  const msg = parsed.data;
  if (msg.to !== self) {
    return Response.json(buildError(self, msg.messageId, "wrong_recipient", `Message is addressed to ${msg.to}`), { status: 400 });
  }
  const handler = handlers[msg.intent] as ((p: unknown, m: AgentMessage) => unknown) | undefined;
  if (!handler) {
    return Response.json(buildError(self, msg.messageId, "unsupported_intent", msg.intent), { status: 400 });
  }
  const payload = IntentSchemas[msg.intent].request.safeParse(msg.payload);
  if (!payload.success) {
    return Response.json(buildError(self, msg.messageId, "bad_payload", inWords(payload.error)), { status: 400 });
  }
  try {
    const out = await handler(payload.data, msg);
    return Response.json(buildReply(self, msg.messageId, out, signPayload(out, keys)));
  } catch (e) {
    return Response.json(buildError(self, msg.messageId, "handler_error", inWords(e)), { status: 500 });
  }
}
