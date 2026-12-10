import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign as edSign,
  verify as edVerify,
  createHash,
  type KeyObject,
} from "node:crypto";
import { canonicalJson } from "./canonical";
import type { Signature } from "./schemas";

/** Hanya untuk server (Node). Jangan impor dari komponen client. */

export interface AgentKeys {
  keyId: string;
  privateKey: KeyObject;
  publicKeyB64: string; // SPKI DER base64
}

/**
 * Memuat kunci Ed25519 dari env `AGENT_PRIVATE_KEY` (PKCS8 DER base64).
 * Jika tidak ada, membuat kunci sementara (cukup untuk dev lokal: agent card
 * selalu memublikasikan kunci publik yang sedang dipakai).
 */
export function loadAgentKeys(agentName: string): AgentKeys {
  const g = globalThis as unknown as Record<string, AgentKeys | undefined>;
  const cacheKey = `__agentKeys_${agentName}`;
  if (g[cacheKey]) return g[cacheKey]!;

  let privateKey: KeyObject;
  const fromEnv = process.env.AGENT_PRIVATE_KEY;
  if (fromEnv) {
    privateKey = createPrivateKey({ key: Buffer.from(fromEnv, "base64"), format: "der", type: "pkcs8" });
  } else {
    if (process.env.VERCEL) {
      // Di serverless tiap instance akan punya kunci berbeda → tanda tangan tak bisa diverifikasi.
      throw new Error(`[${agentName}] AGENT_PRIVATE_KEY wajib diisi saat deploy (jalankan: npm run keys).`);
    }
    privateKey = generateKeyPairSync("ed25519").privateKey;
    console.warn(`[${agentName}] AGENT_PRIVATE_KEY kosong — memakai kunci sementara (dev).`);
  }
  const publicKeyB64 = createPublicKey(privateKey).export({ format: "der", type: "spki" }).toString("base64");
  const keyId = `${agentName}-${createHash("sha256").update(publicKeyB64).digest("hex").slice(0, 12)}`;
  const keys = { keyId, privateKey, publicKeyB64 };
  g[cacheKey] = keys;
  return keys;
}

export function signPayload(payload: unknown, keys: AgentKeys): Signature {
  const value = edSign(null, Buffer.from(canonicalJson(payload)), keys.privateKey).toString("base64");
  return { alg: "Ed25519", keyId: keys.keyId, value };
}

export function verifyPayload(payload: unknown, signature: Signature, publicKeyB64: string): boolean {
  try {
    const pub = createPublicKey({ key: Buffer.from(publicKeyB64, "base64"), format: "der", type: "spki" });
    return edVerify(null, Buffer.from(canonicalJson(payload)), pub, Buffer.from(signature.value, "base64"));
  } catch {
    return false;
  }
}
