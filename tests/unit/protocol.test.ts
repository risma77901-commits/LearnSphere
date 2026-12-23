import assert from "node:assert/strict";
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import {
  AgentCard,
  ESSAY_MAX_LENGTH,
  GradeRequest,
  PROTOCOL_VERSION,
  ScenarioRequest,
  canonicalJson,
  didDocument,
  fetchAgentCard,
  fromMultikey,
  handleAgentRequest,
  issueCredential,
  passportLink,
  proofFits,
  rawPublicKey,
  readPassportLink,
  signPayload,
  toMultikey,
  verifyCredential,
  verifySignature,
  type AgentKeys,
  type AssessmentCredential,
  type AssessmentResult,
} from "@learnsphere/protocol";
import { checkDigit, mrzLines } from "../../packages/ui/src/mrz.ts";

function newKeys(name: string): AgentKeys {
  const { privateKey } = generateKeyPairSync("ed25519");
  return { keyId: `${name}-test`, privateKey, publicKeyB64: createPublicKey(privateKey).export({ format: "der", type: "spki" }).toString("base64") };
}

const SITE = "https://examiner.example";
const result: AssessmentResult = {
  assessmentId: "asm_0123456789abcdef",
  competency: { id: "bio.selection.01", title: "Explain how natural selection changes a population" },
  status: "mastered",
  score: 10,
  maxScore: 12,
  threshold: 8,
  rubricId: "rubric.test.v1",
  rubric: [{ criterion: "Explains it", maxPoints: 12, points: 10, reasoning: "Clear, with “quotes” and an émigré accent." }],
  reasoning: "Good.",
  gaps: [],
  assessor: { agentId: "verifylab", url: SITE },
  issuedAt: "2026-12-22T09:00:00.000Z",
  gradedBy: "test",
};

test("canonical JSON doesn't depend on the order of the keys", () => {
  assert.equal(canonicalJson({ b: 1, a: [{ d: undefined, c: "é" }] }), '{"a":[{"c":"é"}],"b":1}');
  assert.equal(canonicalJson(JSON.parse(JSON.stringify(result))), canonicalJson(Object.fromEntries(Object.entries(result).reverse())));
});

test("a signature fits only the exact result it was made for", async () => {
  const keys = newKeys("verifylab");
  const signature = signPayload(result, keys);
  assert.equal(await verifySignature(result, signature, keys.publicKeyB64), true);
  assert.equal(await verifySignature({ ...result, score: 12 }, signature, keys.publicKeyB64), false);
  assert.equal(await verifySignature({ ...result, extra: true }, signature, keys.publicKeyB64), false);
  assert.equal(await verifySignature(result, signature, newKeys("someone-else").publicKeyB64), false);
  assert.equal(await verifySignature(result, { ...signature, value: "not base64 at all!" }, keys.publicKeyB64), false);
});

test("the credential checks out, and stops doing so when anything changes", async () => {
  const keys = newKeys("verifylab");
  const did = didDocument(SITE, keys.keyId, rawPublicKey(keys));
  const load = async (url: string) => {
    assert.equal(url, `${SITE}/.well-known/did.json`);
    return did;
  };
  const credential = await issueCredential(result, SITE, keys);
  assert.deepEqual(await verifyCredential(credential, load), { ok: true, issuer: "did:web:examiner.example" });

  const better = structuredClone(credential);
  better.credentialSubject.result.score = 12;
  assert.equal((await verifyCredential(better, load)).ok, false);
  const later = structuredClone(credential);
  later.proof!.created = "2030-01-01T00:00:00Z";
  assert.equal((await verifyCredential(later, load)).ok, false);
  // Somebody else's key, even with a correct signature, is not the issuer's.
  const impostor = await issueCredential(result, "https://impostor.example", newKeys("impostor"));
  assert.equal((await verifyCredential({ ...impostor, issuer: credential.issuer }, load)).ok, false);
});

test("agrees with the W3C's own eddsa-jcs-2022 example", async () => {
  // https://github.com/w3c/vc-di-eddsa/blob/main/TestVectors/eddsa-jcs-2022/signedJCS.json
  const multikey = "z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2";
  const context = ["https://www.w3.org/ns/credentials/v2", "https://www.w3.org/ns/credentials/examples/v2"];
  const example = {
    "@context": context,
    id: "urn:uuid:58172aac-d8ba-11ed-83dd-0b3aef56cc33",
    type: ["VerifiableCredential", "AlumniCredential"],
    name: "Alumni Credential",
    description: "A minimum viable example of an Alumni Credential.",
    issuer: "https://vc.example/issuers/5678",
    validFrom: "2023-01-01T00:00:00Z",
    credentialSubject: { id: "did:example:abcdefgh", alumniOf: "The School of Examples" },
    proof: {
      type: "DataIntegrityProof",
      cryptosuite: "eddsa-jcs-2022",
      created: "2023-02-24T23:36:38Z",
      verificationMethod: `did:key:${multikey}#${multikey}`,
      proofPurpose: "assertionMethod",
      "@context": context,
      proofValue: "z2HnFSSPPBzR36zdDgK8PbEHeXbR56YF24jwMpt3R1eHXQzJDMWS93FCzpvJpwTWd3GAVFuUfjoJdcnTMuVor51aX",
    },
  } as unknown as AssessmentCredential;
  assert.equal(await proofFits(example, fromMultikey(multikey)), true);
  assert.equal(await proofFits({ ...example, name: "Alumni Credentials" }, fromMultikey(multikey)), false);
});

test("an Ed25519 key becomes a Multikey and back", () => {
  // RFC 8032, test 1: the public key of a secret key everybody knows.
  const secret = Buffer.from("302e020100300506032b657004220420" + "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60", "hex");
  const privateKey = createPrivateKey({ key: secret, format: "der", type: "pkcs8" });
  const raw = createPublicKey(privateKey).export({ format: "der", type: "spki" }).subarray(-32);
  assert.equal(raw.toString("hex"), "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a");
  assert.match(toMultikey(raw), /^z6Mk/);
  assert.deepEqual(Buffer.from(fromMultikey(toMultikey(raw))), raw);
  assert.equal(sign(null, Buffer.alloc(0), privateKey).toString("hex").slice(0, 16), "e5564300c360ac72");
});

test("a passport survives the trip inside a link", () => {
  const signature = signPayload(result, newKeys("verifylab"));
  const link = passportLink(SITE, { result, signature });
  assert.ok(link.startsWith(`${SITE}/#passport=`));
  assert.deepEqual(JSON.parse(readPassportLink(new URL(link).hash)!), { result, signature });
  assert.equal(readPassportLink(new URL(link).hash.slice(0, -9)), undefined);
  assert.equal(readPassportLink("#check"), undefined);
});

test("the examiner's request has no room for an answer key", () => {
  const request = {
    competency: result.competency,
    activitySummary: { activityId: "act_1", level: "initial", topicsCovered: [], statesExplored: [], practiceScore: { correct: 1, total: 3 } },
  };
  assert.equal(ScenarioRequest.safeParse(request).success, true);
  assert.equal(ScenarioRequest.safeParse({ ...request, answerKey: { q1: "convergent" } }).success, false);
  assert.equal(ScenarioRequest.safeParse({ ...request, activitySummary: { ...request.activitySummary, answers: ["convergent"] } }).success, false);
  const essay = (length: number) => GradeRequest.safeParse({ assessmentId: "asm_1", answers: [{ scenarioId: "s-1", essay: "x".repeat(length) }] }).success;
  assert.deepEqual([essay(0), essay(ESSAY_MAX_LENGTH), essay(ESSAY_MAX_LENGTH + 1)], [false, true, false]);
});

test("any site can have an agent card, whatever its name", () => {
  const card = { protocol: PROTOCOL_VERSION, id: "city-museum", name: "City Museum", description: "", url: SITE, endpoint: `${SITE}/agent`, intents: ["activity.request"], publicKeys: [] };
  assert.equal(AgentCard.safeParse(card).success, true);
  assert.equal(AgentCard.safeParse({ ...card, id: "<b>museum</b>" }).success, false);
});

test("problems between two sites are told in words, not as a list of schema issues", async (t) => {
  let card: object = { protocol: "learnsphere-agent/0.1" };
  const server = createServer((_req, res) => res.end(JSON.stringify(card))).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((ready) => server.once("listening", ready));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await assert.rejects(fetchAgentCard(url), { message: `${url.slice(7)} speaks learnsphere-agent/0.1, this site speaks ${PROTOCOL_VERSION}` });

  const message = { protocol: PROTOCOL_VERSION, messageId: "msg_1", from: "learnsphere", to: "city-museum", intent: "activity.request", reason: "Test", sentAt: "", payload: { level: "initial", answerKey: {} } };
  const refused = await handleAgentRequest(new Request(url, { method: "POST", body: JSON.stringify(message) }), "city-museum", newKeys("city-museum"), { "activity.request": () => ({}) });
  assert.equal(refused.status, 400);
  assert.match((await refused.json()).error.message, /^competency: [^[{]+$/);
});

test("the lines at the bottom of the card have the check digits of a travel passport", () => {
  // The specimen in ICAO Doc 9303, part 4.
  assert.deepEqual(["L898902C3", "740812", "120415", "ZE184226B<<<<<"].map(checkDigit), ["6", "2", "9", "1"]);
  const [line1, line2] = mrzLines(result);
  assert.deepEqual([line1.length, line2.length], [44, 44]);
  assert.match(line1, /^LP<VLBNATURAL<SELECTION<+$/);
});
