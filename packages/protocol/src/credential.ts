import { canonicalJson } from "./canonical";
import { base58Decode, base58Encode, didWebUrl, fromMultikey, type DidDocument } from "./did";
import type { AssessmentResult } from "./schemas";
import { UnsupportedCheckError, verifyBytes } from "./verify";

/**
 * A signed result as a W3C Verifiable Credential (Data Model 2.0), secured with a Data
 * Integrity proof of the `eddsa-jcs-2022` cryptosuite, so tools that have never heard of
 * LearnSphere can check it.
 * https://www.w3.org/TR/vc-data-model-2.0/ and https://www.w3.org/TR/vc-di-eddsa/#eddsa-jcs-2022
 */

export interface DataIntegrityProof {
  type: "DataIntegrityProof";
  cryptosuite: "eddsa-jcs-2022";
  created: string;
  verificationMethod: string;
  proofPurpose: "assertionMethod";
  "@context"?: string[];
  proofValue: string;
}

export interface AssessmentCredential {
  "@context": string[];
  id: string;
  type: string[];
  name: string;
  issuer: { id: string; name: string };
  validFrom: string;
  credentialSubject: { result: AssessmentResult };
  proof?: DataIntegrityProof;
}

/** The JSON-LD context the issuer publishes: it says that `result` is a plain JSON value. */
export const CREDENTIAL_CONTEXT_PATH = "/credential-context.json";

export function credentialContext(issuerUrl: string) {
  const vocab = `${issuerUrl}${CREDENTIAL_CONTEXT_PATH}#`;
  return {
    "@context": {
      "@version": 1.1,
      "@protected": true,
      AssessmentCredential: `${vocab}AssessmentCredential`,
      result: { "@id": `${vocab}result`, "@type": "@json" },
    },
  };
}

/** The credential before it is signed. The whole AssessmentResult is the claim. */
export function buildCredential(result: AssessmentResult, issuerDid: string): AssessmentCredential {
  return {
    "@context": ["https://www.w3.org/ns/credentials/v2", `${result.assessor.url}${CREDENTIAL_CONTEXT_PATH}`],
    id: `${result.assessor.url}/results/${encodeURIComponent(result.assessmentId)}`,
    type: ["VerifiableCredential", "AssessmentCredential"],
    name: `${result.competency.title}: ${result.status === "mastered" ? "mastered" : "not yet mastered"}`,
    issuer: { id: issuerDid, name: "VerifyLab" },
    validFrom: result.issuedAt,
    credentialSubject: { result },
  };
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** The 64 bytes that get signed: SHA-256 of the proof options, then SHA-256 of the document. */
async function hashData(unsecured: object, options: object): Promise<Uint8Array<ArrayBuffer>> {
  const out = new Uint8Array(64);
  out.set(await sha256(canonicalJson(options)), 0);
  out.set(await sha256(canonicalJson(unsecured)), 32);
  return out;
}

/** Add the Data Integrity proof. `sign` makes a raw Ed25519 signature with the issuer's private key. */
export async function secureCredential(
  credential: AssessmentCredential,
  verificationMethod: string,
  sign: (bytes: Uint8Array) => Uint8Array,
): Promise<AssessmentCredential> {
  const options = {
    type: "DataIntegrityProof" as const,
    cryptosuite: "eddsa-jcs-2022" as const,
    created: credential.validFrom,
    verificationMethod,
    proofPurpose: "assertionMethod" as const,
    "@context": credential["@context"],
  };
  const proofValue = `z${base58Encode(sign(await hashData(credential, options)))}`;
  return { ...credential, proof: { ...options, proofValue } };
}

/** The cryptography alone: does the proof fit the contents, with this raw 32-byte key? */
export async function proofFits(credential: AssessmentCredential, publicKey: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const { proof, ...unsecured } = credential;
  if (proof?.cryptosuite !== "eddsa-jcs-2022") return false;
  const { proofValue, ...options } = proof;
  return verifyBytes(await hashData(unsecured, options), base58Decode(proofValue.slice(1)), publicKey);
}

export type CredentialCheck = { ok: true; issuer: string } | { ok: false; reason: string };

/**
 * Check a credential: resolve the issuer's did:web document, find the key, verify the proof.
 *
 * :param credential: The credential as you received it.
 * :param loadDid: How to fetch a DID document. The default asks the issuer's own site.
 */
export async function verifyCredential(
  credential: AssessmentCredential,
  loadDid: (url: string) => Promise<DidDocument> = async (url) => (await fetch(url)).json(),
): Promise<CredentialCheck> {
  const { proof } = credential;
  if (proof?.cryptosuite !== "eddsa-jcs-2022") return { ok: false, reason: "There is no eddsa-jcs-2022 proof on this credential." };
  const issuer = typeof credential.issuer === "string" ? credential.issuer : credential.issuer?.id;
  if (!proof.verificationMethod.startsWith(`${issuer}#`)) return { ok: false, reason: "The key belongs to someone other than the issuer." };
  const doc = await loadDid(didWebUrl(issuer));
  const method = doc.verificationMethod.find((m) => m.id === proof.verificationMethod);
  if (doc.id !== issuer || !method || !doc.assertionMethod.includes(method.id)) return { ok: false, reason: "The issuer does not list this key." };
  const ok = await proofFits(credential, fromMultikey(method.publicKeyMultibase)).catch((e) => {
    if (e instanceof UnsupportedCheckError) throw e;
    return false;
  });
  return ok ? { ok: true, issuer } : { ok: false, reason: "The proof does not match the contents, so something was changed after signing." };
}
