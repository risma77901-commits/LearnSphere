"use client";

import { AssessmentResult, Signature, readPassportLink, verifyCredential, type AssessmentCredential, type DidDocument } from "@learnsphere/protocol/shared";
import { PassportCard, useSignatureCheck, type CheckState } from "@learnsphere/ui";
import { useEffect, useId, useMemo, useState, type DragEvent } from "react";

interface Passport {
  /** Exactly what the file says, unknown fields included, because that is what was signed. */
  result: AssessmentResult;
  signature: string;
  keyId: string;
  /** Set when the file is a Verifiable Credential instead of a plain signed result. */
  credential?: AssessmentCredential;
}

/** Read a passport file: `{ result, signature }`, or a Verifiable Credential around the same result. */
function read(text: string): Passport | { problem: string } {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return { problem: `This isn't valid JSON yet. ${e instanceof Error ? e.message : ""}` };
  }
  const credential = raw?.proof && raw.credentialSubject ? (raw as unknown as AssessmentCredential) : undefined;
  const result = credential ? credential.credentialSubject.result : raw?.result;
  const shape = AssessmentResult.safeParse(result);
  if (!shape.success) {
    const issue = shape.error.issues[0];
    return { problem: `This isn't a Learning Passport${issue?.path.length ? `: check "${issue.path.join(".")}"` : ". It needs a result and a signature"}.` };
  }
  if (credential) {
    return { result: result as AssessmentResult, credential, signature: String(credential.proof?.proofValue ?? ""), keyId: String(credential.proof?.verificationMethod ?? "") };
  }
  const signature = Signature.safeParse(raw.signature);
  if (!signature.success) return { problem: "The signature is missing. Without one, this is just a nice picture." };
  return { result: result as AssessmentResult, signature: signature.data.value, keyId: signature.data.keyId };
}

const isPassport = (p: Passport | { problem: string }): p is Passport => "result" in p;

/** Paste, drop or edit a passport file. The signature is checked here in the browser on every keystroke. */
export function CheckingDesk({ sample, publicKeys, did }: { sample: { result: AssessmentResult; signature: Signature }; publicKeys: { keyId: string; publicKey: string }[]; did: DidDocument }) {
  const id = useId();
  const original = useMemo(() => JSON.stringify(sample, null, 2), [sample]);
  const [text, setText] = useState(original);
  // "Check it at VerifyLab" on a Learning Passport brings that passport along in the address.
  const [brought, setBrought] = useState(false);
  useEffect(() => {
    const passport = readPassportLink(location.hash);
    if (!passport) return;
    history.replaceState(null, "", "#check");
    setText(passport);
    setBrought(true);
  }, []);
  const parsed = useMemo(() => read(text), [text]);
  // While the JSON is half-typed, keep showing the last passport that could be read.
  const [last, setLast] = useState<Passport>(() => parsed as Passport);
  useEffect(() => {
    if (isPassport(parsed)) setLast(parsed);
  }, [parsed]);
  const shown = isPassport(parsed) ? parsed : last;

  const key = publicKeys.find((k) => k.keyId === shown.keyId);
  const signature = useMemo((): Signature => ({ alg: "Ed25519", keyId: shown.keyId, value: shown.signature }), [shown.keyId, shown.signature]);
  const plain = useSignatureCheck(shown.result, shown.credential ? undefined : signature, key?.publicKey);
  const [credentialCheck, setCredentialCheck] = useState<{ of?: AssessmentCredential; state: CheckState }>({ state: "checking" });
  useEffect(() => {
    const credential = shown.credential;
    if (!credential) return;
    let current = true;
    verifyCredential(credential, async () => did)
      .then((c): CheckState => (c.ok ? "genuine" : "forged"))
      .catch((e): CheckState => (e?.name === "UnsupportedCheckError" ? "unsupported" : "forged"))
      .then((state) => current && setCredentialCheck({ of: credential, state }));
    return () => {
      current = false;
    };
  }, [shown.credential, did]);
  const check: CheckState = shown.credential ? (credentialCheck.of === shown.credential ? credentialCheck.state : "checking") : key ? plain : "forged";

  // Only a genuine result is worth looking up.
  const [register, setRegister] = useState<{ of?: string; found?: boolean }>({});
  const lookup = check === "genuine" ? `/api/public/verify?assessmentId=${encodeURIComponent(shown.result.assessmentId)}&signature=${encodeURIComponent(shown.signature)}` : undefined;
  useEffect(() => {
    if (!lookup) return;
    let current = true;
    fetch(lookup)
      .then((r) => r.json())
      .then((r) => current && setRegister({ of: lookup, found: r.issuedByVerifyLab === true }))
      .catch(() => current && setRegister({ of: lookup }));
    return () => {
      current = false;
    };
  }, [lookup]);
  const found = register.of === lookup ? register.found : undefined;

  const open = async (file: File | undefined) => file && setText(await file.text());
  const drop = (e: DragEvent) => {
    e.preventDefault();
    void open(e.dataTransfer.files[0]);
  };

  return (
    <div className="desk" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      <div className="desk-words">
        <h1>We only grade.</h1>
        <p className="lede">VerifyLab never teaches, so it has nothing to protect. It asks questions you haven&apos;t practised, marks them in the open and signs the result. After that, nobody can improve it. Not even us.</p>
        <label htmlFor={id}>{brought ? "This is the passport you brought." : "This is a passport file."} Change anything in it:</label>
        <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} rows={12} aria-describedby={`${id}-verdict`} />
        <div className="actions">
          <label className="btn quiet small">
            Open a passport file
            <input type="file" accept="application/json,.json" onChange={(e) => open(e.target.files?.[0])} />
          </label>
          <button type="button" className="btn quiet small" onClick={() => setText(original)} disabled={text === original}>
            Put the sample back
          </button>
        </div>
      </div>
      <div>
        <PassportCard result={shown.result} signature={shown.signature} check={isPassport(parsed) ? check : "checking"} note="Issued by VerifyLab" />
        <div className="desk-verdict" id={`${id}-verdict`} role="status">
          {!isPassport(parsed) ? (
            <p>{parsed.problem}</p>
          ) : check === "genuine" ? (
            <>
              <p>
                <b>Genuine.</b> Every value is exactly as VerifyLab signed it. Your browser worked that out by itself.
              </p>
              <p>{found === undefined ? "Looking it up in our register…" : found ? "It is in our register too." : "It is not in our register any more. We keep results for 120 days; the signature lasts longer than that."}</p>
            </>
          ) : check === "forged" ? (
            <p>
              <b>Not genuine.</b> {key || shown.credential ? "Something was changed after VerifyLab signed it. One full stop is enough." : "It was signed with a key that isn't ours."}
            </p>
          ) : check === "unsupported" ? (
            <p>This browser can&apos;t check Ed25519 signatures. Any browser updated since mid-2025 can.</p>
          ) : (
            <p>Checking…</p>
          )}
        </div>
      </div>
    </div>
  );
}
