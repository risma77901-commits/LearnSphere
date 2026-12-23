import { COMPETENCIES, PROTOCOL_VERSION, didDocument, rawPublicKey } from "@learnsphere/protocol";
import { Waves } from "@learnsphere/ui";
import { CheckingDesk } from "@/components/CheckingDesk";
import { Refusal } from "@/components/Refusal";
import { Rubrics } from "@/components/Rubrics";
import { SELF_URL, keys } from "@/lib/config";
import { examFor, publicRubric } from "@/lib/exams";
import { sampleResult } from "@/lib/issued";

export const dynamic = "force-dynamic";

export default async function Home() {
  const k = keys();
  const { result, signature } = await sampleResult();
  return (
    <main>
      <section className="band purple desk-band" id="check">
        <Waves y={0.86} />
        <div className="wrap">
          <CheckingDesk sample={{ result, signature }} publicKeys={[{ keyId: k.keyId, publicKey: k.publicKeyB64 }]} did={didDocument(SELF_URL, k.keyId, rawPublicKey(k))} />
        </div>
      </section>

      <section className="band" id="rubrics">
        <div className="wrap">
          <div className="band-head">
            <h2>Read the mark scheme before you sit the exam</h2>
            <p className="lede">Students see these criteria next to the question. The scenarios and our marking notes stay here until the exam starts.</p>
          </div>
          <Rubrics exams={COMPETENCIES.map((c) => ({ id: c.id, title: c.short, competency: c.title, rubric: publicRubric(examFor(c.id)) }))} />
        </div>
      </section>

      <section className="band ruled">
        <div className="wrap two">
          <div className="band-head">
            <h2>We’d rather not know</h2>
            <p className="lede">An examiner who has seen the answer key, or knows whose paper it is, isn’t much of an examiner. So a request may hold the competency and a short summary of what was practised. Anything else and we send it back.</p>
            <p>That is a rule in the code, not a promise. Try it: this button sends a real request with an answer key tucked inside. (A made-up one. We have never seen the real one, which is the point.)</p>
          </div>
          <Refusal protocol={PROTOCOL_VERSION} competency={{ id: COMPETENCIES[0].id, title: COMPETENCIES[0].title }} />
        </div>
      </section>

      <section className="band ruled" id="developers">
        <div className="wrap two">
          <div className="band-head">
            <h2>Check results on your own site</h2>
            <p className="lede">Every result is signed with Ed25519, and also issued as a W3C Verifiable Credential. You need our public key and nothing else: no account, no API key, no call to us.</p>
            <dl className="facts">
              <div>
                <dt>Key id</dt>
                <dd>
                  <code>{k.keyId}</code>
                </dd>
              </div>
              <div>
                <dt>Public key (SPKI, base64)</dt>
                <dd>
                  <code>{k.publicKeyB64}</code>
                </dd>
              </div>
              <div>
                <dt>Agent endpoint</dt>
                <dd>
                  <code>POST {SELF_URL}/api/agent</code>
                </dd>
              </div>
            </dl>
          </div>
          <figure className="code">
            <figcaption>In a browser or in Node 20+, with a passport file</figcaption>
            <pre tabIndex={0}>
              <code>{`const { result, signature } = passport;

const card = await fetch(
  "${SELF_URL}/.well-known/agent.json"
).then((r) => r.json());
const { publicKey } = card.publicKeys.find(
  (k) => k.keyId === signature.keyId
);

const bytes = (b64) =>
  Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
// JSON with sorted keys and no spaces (RFC 8785)
const canon = (v) =>
  Array.isArray(v) ? \`[\${v.map(canon)}]\`
  : v && typeof v === "object"
    ? \`{\${Object.keys(v).sort().map((k) =>
        \`\${JSON.stringify(k)}:\${canon(v[k])}\`)}}\`
    : JSON.stringify(v);

const key = await crypto.subtle.importKey(
  "spki", bytes(publicKey), "Ed25519", false, ["verify"]
);
const genuine = await crypto.subtle.verify(
  "Ed25519", key, bytes(signature.value),
  new TextEncoder().encode(canon(result))
);`}</code>
            </pre>
          </figure>
        </div>
      </section>
    </main>
  );
}
