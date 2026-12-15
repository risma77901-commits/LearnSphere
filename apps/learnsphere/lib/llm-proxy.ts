import { createHash } from "node:crypto";
import { OPENLAB_URL, SELF_URL, VERIFYLAB_URL } from "./config";

/**
 * Default inference for the three LearnSphere sites (spec §4, "Default inference"):
 * a publisher-funded, OpenAI-compatible router so visitors can chat without a key.
 * The browser runtime calls it with no Authorization header; the site's keys stay here.
 * A visitor who adds their own key moves to the manifest's byok_router instead, and that
 * key never reaches this endpoint.
 *
 * It tries a chain of official free tiers, one account and key each, and skips every
 * provider without a key. A provider that answers 429 or a quota error rests for a while
 * and the next one is tried. Each provider uses a small, fast model with a generous free
 * quota by default; every model can be changed through the environment.
 */
export interface Upstream {
  id: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

interface ProviderSpec {
  id: string;
  keyEnv: string;
  modelEnv: string;
  baseUrl: string;
  /** Small, fast default with a generous free quota that still calls tools reliably. */
  model: string;
}

/** Default order: fastest and most generous free tiers first; the random free router last. */
export const PROVIDERS: ProviderSpec[] = [
  { id: "groq", keyEnv: "GROQ_API_KEY", modelEnv: "GROQ_ROUTER_MODEL", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-20b" },
  { id: "cerebras", keyEnv: "CEREBRAS_API_KEY", modelEnv: "CEREBRAS_ROUTER_MODEL", baseUrl: "https://api.cerebras.ai/v1", model: "gpt-oss-120b" },
  { id: "gemini", keyEnv: "GEMINI_API_KEY", modelEnv: "GEMINI_ROUTER_MODEL", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-3.8-flash" },
  { id: "mistral", keyEnv: "MISTRAL_API_KEY", modelEnv: "MISTRAL_ROUTER_MODEL", baseUrl: "https://api.mistral.ai/v1", model: "mistral-small-latest" },
  { id: "openrouter", keyEnv: "OPENROUTER_API_KEY", modelEnv: "OPENROUTER_ROUTER_MODEL", baseUrl: "https://openrouter.ai/api/v1", model: "openrouter/free" },
];

/** The providers that have a key, in order. LLM_PROXY_* (any OpenAI-compatible provider) goes first. */
export function upstreams(env: NodeJS.ProcessEnv = process.env): Upstream[] {
  const out: Upstream[] = [];
  if (env.LLM_PROXY_BASE_URL && env.LLM_PROXY_API_KEY && env.LLM_PROXY_MODEL) {
    out.push({ id: "custom", baseUrl: env.LLM_PROXY_BASE_URL.replace(/\/+$/, ""), apiKey: env.LLM_PROXY_API_KEY, model: env.LLM_PROXY_MODEL });
  }
  const order = (env.LLM_ROUTER_ORDER ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const specs = order.length ? order.map((id) => PROVIDERS.find((p) => p.id === id)).filter((p): p is ProviderSpec => !!p) : PROVIDERS;
  for (const p of specs) {
    const key = env[p.keyEnv];
    const baseUrl = (env[`${p.id.toUpperCase()}_ROUTER_BASE_URL`] || p.baseUrl).replace(/\/+$/, "");
    if (key) out.push({ id: p.id, baseUrl, apiKey: key, model: env[p.modelEnv] || p.model });
  }
  return out;
}

/* ---------------- Rest a provider after 429 / quota errors ---------------- */

const resting = new Map<string, number>();

export function isResting(id: string, now = Date.now()): boolean {
  const until = resting.get(id);
  return until !== undefined && until > now;
}

/** Rest a provider for Retry-After seconds (capped), or 60 s; a spent daily quota rests longer. */
export function rest(id: string, retryAfter: string | null, quotaSpent: boolean, now = Date.now()) {
  const secs = Number(retryAfter);
  const ms = Number.isFinite(secs) && secs > 0 ? Math.min(secs, 3600) * 1000 : quotaSpent ? 15 * 60_000 : 60_000;
  resting.set(id, now + ms);
}

/** Should the router move on to the next provider after this status? */
export function shouldFallBack(status: number): boolean {
  // 429 rate limit / quota, 402 out of credit, 401/403 bad or blocked key, 404 model gone,
  // 400/422 a request this provider's dialect refuses, 5xx provider trouble.
  return status === 429 || status === 402 || status === 401 || status === 403 || status === 404 || status === 400 || status === 422 || status >= 500;
}

/* ---------------- Cache identical requests ---------------- */

interface CacheEntry {
  at: number;
  provider: string;
  contentType: string;
  body: string;
}

const CACHE_TTL_MS = Number(process.env.LLM_CACHE_TTL_SECONDS ?? 600) * 1000;
const CACHE_MAX_ENTRIES = 300;
const CACHE_MAX_BYTES = 256 * 1024;
const cache = new Map<string, CacheEntry>();

/** The cache key: the request as sent, minus fields that do not change the answer. */
export function cacheKey(body: Record<string, unknown>): string {
  const { model: _m, max_tokens: _t, max_completion_tokens: _c, stream_options: _s, user: _u, ...rest } = body;
  return createHash("sha256").update(JSON.stringify(rest)).digest("hex");
}

export function cacheGet(key: string, now = Date.now()): CacheEntry | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (now - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  // Refresh its place in the LRU order.
  cache.delete(key);
  cache.set(key, hit);
  return hit;
}

export function cacheSet(key: string, entry: CacheEntry) {
  if (CACHE_TTL_MS <= 0 || entry.body.length > CACHE_MAX_BYTES) return;
  cache.set(key, entry);
  while (cache.size > CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
}

/** Only a finished, error-free answer is worth replaying. */
export function completeAnswer(contentType: string, body: string): boolean {
  if (contentType.includes("event-stream")) return body.includes("[DONE]") && !/"error"\s*:/.test(body);
  try {
    const j = JSON.parse(body);
    return Array.isArray(j.choices) && j.choices.length > 0 && !j.error;
  } catch {
    return false;
  }
}

/* ---------------- Origins and per-IP limit ---------------- */

/** Only the three LearnSphere sites may use the free router from a browser. */
export function allowedOrigins(): Set<string> {
  const extra = (process.env.LLM_PROXY_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return new Set([SELF_URL, OPENLAB_URL, VERIFYLAB_URL, ...extra].map((u) => new URL(u).origin));
}

export const LIMITS = {
  maxBodyBytes: 256 * 1024,
  /** Answers in this app are short; a low cap saves free-tier tokens. */
  maxTokens: Number(process.env.LLM_PROXY_MAX_TOKENS ?? 1024),
  perIpPerHour: Number(process.env.LLM_PROXY_PER_IP_PER_HOUR ?? 120),
};

/** Best-effort per-IP limit (per server instance). Pair it with spending caps on the provider keys. */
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
