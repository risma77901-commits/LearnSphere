import { LIMITS, allowedOrigins, overLimit, upstream } from "@/lib/llm-proxy";

export const maxDuration = 60;

function cors(origin: string | null): Record<string, string> {
  if (!origin || !allowedOrigins().has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function text(status: number, message: string, origin: string | null) {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...cors(origin) } });
}

export function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  return new Response(null, { status: 204, headers: cors(origin) });
}

/** OpenAI-compatible chat completions, paid for by LearnSphere, for the three LearnSphere sites. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) {
    return text(403, "This free model router only serves the LearnSphere, OpenLab and VerifyLab pages.", origin);
  }
  const up = upstream();
  if (!up) {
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
  // The proxy picks its own model and token cap, whatever the network file suggests.
  body.model = up.model;
  delete body.max_completion_tokens;
  body.max_tokens = Math.min(Number(body.max_tokens) || LIMITS.maxTokens, LIMITS.maxTokens);

  let res: Response;
  try {
    res = await fetch(`${up.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${up.apiKey}` },
      body: JSON.stringify(body),
    });
  } catch {
    return text(502, "The free model provider could not be reached. Try again, or add your own key in ⚙ AI model settings.", origin);
  }
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    console.error("LLM proxy upstream error", res.status, detail);
    const status = res.status === 429 ? 429 : 502;
    return text(status, status === 429 ? "The free model is busy right now. Wait a minute, or add your own key in ⚙ AI model settings." : `The free model provider failed (HTTP ${res.status}). Add your own key in ⚙ AI model settings to keep going.`, origin);
  }
  return new Response(res.body, {
    status: 200,
    headers: { "Content-Type": res.headers.get("content-type") ?? "text/event-stream", "Cache-Control": "no-store", ...cors(origin) },
  });
}
