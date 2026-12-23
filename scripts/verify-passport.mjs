// Checks a Learning Passport on your own computer. One file, no dependencies, Node 20 or newer.
//
//   npm run verify-passport -- passport.json
//   npm run verify-passport -- https://…/passport/<id>/passport.json
//   npm run verify-passport -- passport.json --issuer https://examiner.example
//   npm run verify-passport -- passport.json --key <public key, SPKI base64>     (works offline)
//
// It trusts one examiner: VerifyLab, or the one you name with --issuer. It asks that site for
// its public key, and LearnSphere for nothing. Exit code 0: genuine. 1: not genuine. 2: can't tell.
import { createHash, createPublicKey, verify } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";

const VERIFYLAB = "https://learnsphere-verifylab.vercel.app";

/** JSON with sorted keys and no spaces (RFC 8785), so both sides hash the same bytes. */
function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined);
  return `{${keys.sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
}

/** An examiner's Ed25519 key, as published on its agent card (SPKI, base64). */
const importKey = (spki) => createPublicKey({ key: Buffer.from(spki, "base64"), format: "der", type: "spki" });

function base58Decode(text) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = 0n;
  for (const char of text) n = n * 58n + BigInt(alphabet.indexOf(char));
  const hex = n.toString(16);
  const zeros = text.length - text.replace(/^1+/, "").length;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex.length % 2 ? `0${hex}` : hex, "hex")]);
}

/** The W3C credential's proof: eddsa-jcs-2022, https://www.w3.org/TR/vc-di-eddsa/#eddsa-jcs-2022 */
function credentialFits(credential, key) {
  const { proof, ...unsecured } = credential;
  if (proof?.cryptosuite !== "eddsa-jcs-2022") return false;
  const { proofValue, ...options } = proof;
  const hash = (value) => createHash("sha256").update(canonical(value)).digest();
  return verify(null, Buffer.concat([hash(options), hash(unsecured)]), key, base58Decode(proofValue.slice(1)));
}

async function read(source) {
  if (!/^https?:/.test(source)) return JSON.parse(await readFile(source, "utf8"));
  const res = await fetch(source, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`${source} answered HTTP ${res.status}`);
  return res.json();
}

function finish(code, ...lines) {
  console.log(lines.join("\n"));
  process.exit(code);
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { issuer: { type: "string" }, key: { type: "string" } } });
  if (positionals.length !== 1) finish(2, "Usage: npm run verify-passport -- <passport file or address> [--issuer <examiner's address>] [--key <public key>]");

  const passport = await read(positionals[0]);
  // A credential on its own holds the same result.
  const credential = passport.proof ? passport : passport.credential;
  const result = passport.result ?? credential?.credentialSubject?.result;
  if (!result?.competency || !(passport.signature || credential)) finish(2, "This isn't a Learning Passport: it needs a result and a signature.");

  const issuer = new URL(values.issuer ?? VERIFYLAB).origin;
  let spki = values.key;
  if (!spki) {
    const keyId = passport.signature?.keyId ?? credential.proof.verificationMethod.split("#")[1];
    const card = await read(`${issuer}/.well-known/agent.json`);
    spki = card.publicKeys.find((k) => k.keyId === keyId)?.publicKey;
    if (!spki) finish(1, `Not genuine. It is signed with ${keyId}, and ${issuer} has no such key.`, "If you trust another examiner, name it with --issuer.");
  }

  const key = importKey(spki);
  const fits =
    (!passport.signature || verify(null, Buffer.from(canonical(result)), key, Buffer.from(passport.signature.value, "base64"))) &&
    // The credential must hold the same result, or the file says two different things.
    (!credential || (credentialFits(credential, key) && canonical(credential.credentialSubject.result) === canonical(result)));
  if (!fits) finish(1, "Not genuine. Something was changed after it was signed.");

  const date = new Date(result.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  finish(
    0,
    `Genuine. Signed by ${values.key ? "the key you gave" : issuer === VERIFYLAB ? "VerifyLab" : issuer} on ${date}.`,
    `  ${result.competency.title}`,
    `  ${result.score} of ${result.maxScore} points, ${result.status === "mastered" ? "mastered" : "not yet mastered"} (${result.threshold} needed)`,
    ...(result.specimen ? ["  It says it is a specimen from the quick tour, so it proves that the signature works and nothing else."] : []),
    ...(credential && passport.signature ? ["  The W3C Verifiable Credential in the file fits too."] : []),
  );
}

main().catch((e) => finish(2, `Can't tell: ${e.message}`));
