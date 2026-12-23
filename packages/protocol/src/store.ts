import { Redis } from "@upstash/redis";
import { PRODUCTION_URLS } from "./constants";
import type { AgentId } from "./schemas";

/**
 * Simple key-value store.
 * - Online (Vercel): free Upstash Redis, enabled automatically when
 *   UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_URL/TOKEN from the Vercel integration) are set.
 * - Local: in-memory Map.
 * All three apps may share one database; each app uses its own key prefix.
 */
export interface Store<T> {
  get(id: string): Promise<T | undefined>;
  set(id: string, value: T): Promise<void>;
}

const TTL_SECONDS = 60 * 60 * 24 * 120; // 120 days, so a Passport link still opens after the judging period

let redis: Redis | null | undefined;
function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  if (!redis && process.env.VERCEL) {
    console.warn("[store] Upstash Redis not configured — data is in memory only and may be lost between requests.");
  }
  return redis;
}

export function storageBackend(): "upstash" | "memory" {
  return getRedis() ? "upstash" : "memory";
}

export function createStore<T>(namespace: string): Store<T> {
  const g = globalThis as unknown as Record<string, Map<string, T> | undefined>;
  const memKey = `__store_${namespace}`;
  const mem = (g[memKey] ??= new Map<string, T>());

  return {
    async get(id) {
      const r = getRedis();
      if (!r) return mem.get(id);
      return ((await r.get<T>(`${namespace}:${id}`)) ?? undefined) as T | undefined;
    },
    async set(id, value) {
      const r = getRedis();
      if (!r) {
        mem.set(id, value);
        return;
      }
      await r.set(`${namespace}:${id}`, value, { ex: TTL_SECONDS });
    },
  };
}

/** Public URL of this site: PUBLIC_URL, else the Vercel production domain, else localhost. */
export function resolveSelfUrl(defaultPort: number): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `http://localhost:${defaultPort}`;
}

const LOCAL_URLS: Record<AgentId, string> = { learnsphere: "http://localhost:3000", openlab: "http://127.0.0.1:3001", verifylab: "http://127.0.0.1:3002" };

/** Links to the three sites, for headers and footers: from the environment, else production or localhost. */
export function siteUrls(): Record<AgentId, string> {
  const url = (id: AgentId) => process.env[`${id.toUpperCase()}_URL`]?.replace(/\/$/, "") || (process.env.VERCEL ? PRODUCTION_URLS[id] : LOCAL_URLS[id]);
  return { learnsphere: url("learnsphere"), openlab: url("openlab"), verifylab: url("verifylab") };
}
