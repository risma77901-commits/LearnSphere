import { OPENLAB_URL, SELF_URL, VERIFYLAB_URL } from "./config";

/**
 * Default inference for the three LearnSphere sites (spec §4, "Default inference"):
 * a publisher-funded, OpenAI-compatible router so visitors can chat without a key.
 * The browser runtime calls it with no Authorization header; the site's key stays here.
 * A visitor who adds their own key moves to the manifest's byok_router instead, and that
 * key never reaches this endpoint.
 */
export interface Upstream {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export function upstream(): Upstream | null {
  const env = process.env;
  if (env.LLM_PROXY_BASE_URL && env.LLM_PROXY_API_KEY && env.LLM_PROXY_MODEL) {
    return { baseUrl: env.LLM_PROXY_BASE_URL.replace(/\/+$/, ""), apiKey: env.LLM_PROXY_API_KEY, model: env.LLM_PROXY_MODEL };
  }
  if (env.GROQ_API_KEY) {
    return { baseUrl: "https://api.groq.com/openai/v1", apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL ?? "openai/gpt-oss-120b" };
  }
  if (env.GEMINI_API_KEY) {
    return {
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL ?? "gemini-3.8-flash",
    };
  }
  return null;
}

/** Only the three LearnSphere sites may use the free router from a browser. */
export function allowedOrigins(): Set<string> {
  const extra = (process.env.LLM_PROXY_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return new Set([SELF_URL, OPENLAB_URL, VERIFYLAB_URL, ...extra].map((u) => new URL(u).origin));
}

export const LIMITS = {
  maxBodyBytes: 256 * 1024,
  maxTokens: Number(process.env.LLM_PROXY_MAX_TOKENS ?? 2048),
  perIpPerHour: Number(process.env.LLM_PROXY_PER_IP_PER_HOUR ?? 120),
};

/** Best-effort per-IP limit (per server instance). Pair it with a spending cap on the provider key. */
const hits = new Map<string, { windowStart: number; count: number }>();

export function overLimit(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.windowStart > 3_600_000) {
    hits.set(ip, { windowStart: now, count: 1 });
    if (hits.size > 10_000) hits.clear();
    return false;
  }
  h.count += 1;
  return h.count > LIMITS.perIpPerHour;
}
