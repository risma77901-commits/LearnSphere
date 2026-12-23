import { DID_DOCUMENT_PATH } from "./constants";

/**
 * Just enough of did:web and Multikey to publish an agent's Ed25519 key in the form other
 * credential tools expect.
 * https://w3c-ccg.github.io/did-method-web/ and https://www.w3.org/TR/cid-1.0/#Multikey
 */

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ED25519_PREFIX = [0xed, 0x01];

export function base58Encode(bytes: Uint8Array): string {
  const digits: number[] = [];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = (carry / 58) | 0;
    }
    for (; carry; carry = (carry / 58) | 0) digits.push(carry % 58);
  }
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  return "1".repeat(zeros) + digits.reverse().map((d) => B58[d]).join("");
}

export function base58Decode(text: string): Uint8Array<ArrayBuffer> {
  const bytes: number[] = [];
  for (const char of text) {
    let carry = B58.indexOf(char);
    if (carry < 0) throw new Error("Not base58");
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    for (; carry; carry >>= 8) bytes.push(carry & 0xff);
  }
  let zeros = 0;
  while (zeros < text.length && text[zeros] === "1") zeros++;
  const out = new Uint8Array(zeros + bytes.length);
  out.set(bytes.reverse(), zeros);
  return out;
}

/** Raw 32-byte Ed25519 public key -> Multikey ("z6Mk..."). */
export function toMultikey(rawPublicKey: Uint8Array): string {
  return `z${base58Encode(new Uint8Array([...ED25519_PREFIX, ...rawPublicKey]))}`;
}

/** Multikey ("z6Mk...") -> raw 32-byte Ed25519 public key. */
export function fromMultikey(multikey: string): Uint8Array<ArrayBuffer> {
  if (!multikey.startsWith("z")) throw new Error("Not a base58btc Multikey");
  const bytes = base58Decode(multikey.slice(1));
  if (bytes.length !== 34 || bytes[0] !== ED25519_PREFIX[0] || bytes[1] !== ED25519_PREFIX[1]) throw new Error("Not an Ed25519 Multikey");
  return bytes.slice(2);
}

/** https://example.com -> did:web:example.com (a port is percent-encoded, as did:web asks). */
export function didWeb(siteUrl: string): string {
  return `did:web:${encodeURIComponent(new URL(siteUrl).host)}`;
}

/** Where a did:web document lives. Local hosts use http, so the check also works in development. */
export function didWebUrl(did: string): string {
  const host = decodeURIComponent(did.replace(/^did:web:/, "").split(/[:#]/)[0]);
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  return `${local ? "http" : "https"}://${host}${DID_DOCUMENT_PATH}`;
}

export interface DidDocument {
  "@context": string[];
  id: string;
  verificationMethod: { id: string; type: "Multikey"; controller: string; publicKeyMultibase: string }[];
  assertionMethod: string[];
}

export function didDocument(siteUrl: string, keyId: string, rawPublicKey: Uint8Array): DidDocument {
  const id = didWeb(siteUrl);
  const key = `${id}#${keyId}`;
  return {
    "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
    id,
    verificationMethod: [{ id: key, type: "Multikey", controller: id, publicKeyMultibase: toMultikey(rawPublicKey) }],
    assertionMethod: [key],
  };
}
