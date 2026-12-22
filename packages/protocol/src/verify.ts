import { canonicalJson } from "./canonical";
import type { AgentCard, Signature } from "./schemas";

/**
 * Signature checks that run anywhere WebCrypto does: in a visitor's browser, in Node, in a worker.
 * Nothing here talks to LearnSphere, so a check never depends on trusting us.
 */

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Thrown when the browser has no Ed25519 support, which is not the same as a bad signature. */
export class UnsupportedCheckError extends Error {
  constructor() {
    super("This browser cannot check Ed25519 signatures. Any browser updated since mid-2025 can.");
    this.name = "UnsupportedCheckError";
  }
}

async function importKey(format: "spki" | "raw", bytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  try {
    return await crypto.subtle.importKey(format, bytes, { name: "Ed25519" }, true, ["verify"]);
  } catch (e) {
    if (e instanceof DOMException && e.name === "NotSupportedError") throw new UnsupportedCheckError();
    throw e;
  }
}

/** Verify a detached Ed25519 signature over raw bytes with a raw 32-byte public key. */
export async function verifyBytes(bytes: Uint8Array<ArrayBuffer>, signature: Uint8Array<ArrayBuffer>, publicKey: Uint8Array<ArrayBuffer>): Promise<boolean> {
  return crypto.subtle.verify({ name: "Ed25519" }, await importKey("raw", publicKey), signature, bytes);
}

/**
 * Verify a signature over canonicalJson(payload), as every LearnSphere agent makes them.
 *
 * :param payload: The data as you hold it, such as a passport's `result`.
 * :param signature: The signature that came with it.
 * :param publicKeySpkiB64: The signer's key from its agent card (SPKI DER, base64).
 * :return: True only when these exact values were signed with that key.
 */
export async function verifySignature(payload: unknown, signature: Signature, publicKeySpkiB64: string): Promise<boolean> {
  const key = await importKey("spki", fromBase64(publicKeySpkiB64));
  try {
    return await crypto.subtle.verify({ name: "Ed25519" }, key, fromBase64(signature.value), new TextEncoder().encode(canonicalJson(payload)));
  } catch {
    return false; // Malformed base64: not a signature at all.
  }
}

/** The key in an agent card that a signature says it was made with. */
export function keyFor(card: Pick<AgentCard, "publicKeys">, signature: Signature): string | undefined {
  return card.publicKeys.find((k) => k.keyId === signature.keyId)?.publicKey;
}
