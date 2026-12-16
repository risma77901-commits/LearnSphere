import {
  LIMITS,
  allowedOrigins,
  cacheGet,
  cacheKey,
  cacheSet,
  completeAnswer,
  isResting,
  overLimit,
  rest,
  shouldFallBack,
  upstreams,
} from "@/lib/llm-proxy";

export const maxDuration = 60;

function cors(origin: string | null): Record<string, string> {
  if (!origin || !allowedOrigins().has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Expose-Headers": "X-LearnSphere-Router, X-LearnSphere-Cache",
    Vary: "Origin",
  };
}

function text(status: number, message: string, origin: string | null) {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...cors(origin) } });
}

export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

/**
 * OpenAI-compatible chat completions, paid for by LearnSphere's free-tier accounts, for the
 * three LearnSphere sites. Tries each configured provider in order and moves on after a
 * 429, a quota error or another provider failure. Identical requests are answered from a
 * short-lived cache.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) {
    return text(403, "This free model router only serves the LearnSphere, OpenLab and VerifyLab pages.", origin);
  }
  const chain = upstreams();
  if (!chain.length) {
    return text(503, "The free model on this site is not set up. Add your own key in ⚙ AI model settings to keep going.", origin);
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (overLimit(ip)) {
    return text(429, "This hour's free allowance on LearnSphere is used up. Add your own key in ⚙ AI model settings to keep going.", origin);
  }
  // Never forward a browser Authorization header: the visitor's own key goes to byok_router only.
  const raw = await req.text();
  if (raw.length > LIMITS.maxBodyBytes) return text(413, "This request is too large for the free model router.", origin);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return text(400, "The request body is not valid JSON.", origin);
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !Array.isArray(body.messages)) {
    return text(400, "The request body must be a chat completions object with messages.", origin);
  }

  const key = cacheKey(body);
  const hit = cacheGet(key);
  if (hit) {
    return new Response(hit.body, {
      status: 200,
      headers: { "Content-Type": hit.contentType, "Cache-Control": "no-store", "X-LearnSphere-Router": hit.provider, "X-LearnSphere-Cache": "hit", ...cors(origin) },
    });
  }

  // The router picks each provider's model and a token cap, whatever the network file suggests.
  const maxTokens = Math.min(Number(body.max_tokens) || LIMITS.maxTokens, LIMITS.maxTokens);
  const { max_completion_tokens: _drop, ...base } = body;
  const ready = chain.filter((u) => !isResting(u.id));
  // When every provider rests, still try them all rather than refuse outright.
  const tryList = ready.length ? ready : chain;
  let lastStatus = 0;

  for (const up of tryList) {
    let res: Response;
    try {
      res = await fetch(`${up.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${up.apiKey}` },
        body: JSON.stringify({ ...base, model: up.model, max_tokens: maxTokens }),
      });
    } catch (e) {
      console.error(`LLM router: ${up.id} unreachable`, String(e));
      rest(up.id, null, false);
      lastStatus = 502;
      continue;
    }
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      console.error(`LLM router: ${up.id} HTTP ${res.status}`, detail);
      lastStatus = res.status;
      if (res.status === 429 || res.status === 402) rest(up.id, res.headers.get("retry-after"), /quota|daily|exhaust|credit/i.test(detail));
      else if (res.status === 401 || res.status === 403 || res.status >= 500) rest(up.id, null, false);
      if (shouldFallBack(res.status)) continue;
      return text(502, `The free model provider failed (HTTP ${res.status}). Add your own key in ⚙ AI model settings to keep going.`, origin);
    }

    const contentType = res.headers.get("content-type") ?? "text/event-stream";
    const headers = { "Content-Type": contentType, "Cache-Control": "no-store", "X-LearnSphere-Router": up.id, "X-LearnSphere-Cache": "miss", ...cors(origin) };
    if (!res.body) return new Response(null, { status: 200, headers });

    // Stream the answer through unchanged, keeping a copy for the cache.
    const decoder = new TextDecoder();
    let copy = "";
    let tooBig = false;
    const tee = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        if (!tooBig) {
          copy += decoder.decode(chunk, { stream: true });
          if (copy.length > 256 * 1024) tooBig = true;
        }
        controller.enqueue(chunk);
      },
      flush() {
        copy += decoder.decode();
        if (!tooBig && completeAnswer(contentType, copy)) cacheSet(key, { at: Date.now(), provider: up.id, contentType, body: copy });
      },
    });
    return new Response(res.body.pipeThrough(tee), { status: 200, headers });
  }

  return lastStatus === 429 || lastStatus === 402
    ? text(429, "All of LearnSphere's free models are busy or out of quota right now. Wait a minute, or add your own key in ⚙ AI model settings.", origin)
    : text(502, "The free model providers could not answer. Try again, or add your own key in ⚙ AI model settings.", origin);
}
