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
import { buildCredential, secureCredential, type AssessmentCredential } from "./credential";
import { didWeb } from "./did";
import type { AssessmentResult, Signature } from "./schemas";

/** Server only (Node). Do not import from client components. */

export interface AgentKeys {
  keyId: string;
  privateKey: KeyObject;
  publicKeyB64: string; // SPKI DER base64
}

/**
 * Loads the Ed25519 key from env `AGENT_PRIVATE_KEY` (PKCS8 DER base64).
 * If missing, generates a temporary key (fine for local dev: the agent card
 * always publishes the public key currently in use).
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
      // On serverless every instance would get a different key → signatures could not be verified.
      throw new Error(`[${agentName}] AGENT_PRIVATE_KEY is required when deployed (run: npm run keys -- --print).`);
    }
    privateKey = generateKeyPairSync("ed25519").privateKey;
    console.warn(`[${agentName}] AGENT_PRIVATE_KEY not set — using a temporary key (dev).`);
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

/** The raw 32-byte public key: an Ed25519 SPKI is a fixed 12-byte header followed by the key. */
export function rawPublicKey(keys: AgentKeys): Uint8Array {
  return new Uint8Array(Buffer.from(keys.publicKeyB64, "base64").subarray(-32));
}

/** Issue a result as a W3C Verifiable Credential, signed with the same key as the plain signature. */
export function issueCredential(result: AssessmentResult, siteUrl: string, keys: AgentKeys): Promise<AssessmentCredential> {
  const did = didWeb(siteUrl);
  return secureCredential(buildCredential(result, did), `${did}#${keys.keyId}`, (bytes) => new Uint8Array(edSign(null, bytes, keys.privateKey)));
}
