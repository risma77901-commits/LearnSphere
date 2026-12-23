import { fetchAgentCard, findCompetency, keyFor, passportLink, type Signature } from "@learnsphere/protocol";
import { ForgePassport, Waves, formatDate, statusLabel } from "@learnsphere/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentTrace } from "@/components/AgentTrace";
import { CopyLink } from "@/components/CopyLink";
import { VERIFYLAB_URL } from "@/lib/config";
import { getSession } from "@/lib/store";
import type { LearningSession } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Learning Passport", robots: { index: false } };

/** Sessions from before December 2026 didn't keep the key that LearnSphere checked with. */
async function publishedKey(signature: Signature): Promise<string | undefined> {
  return fetchAgentCard(VERIFYLAB_URL).then(
    (card) => keyFor(card, signature),
    () => undefined,
  );
}

/** Who gave the points. When a keyword check did, the result's own reasoning already says so. */
function markedBy(gradedBy: string): string | undefined {
  if (gradedBy === "stub-keyword") return undefined;
  const [provider, ...model] = gradedBy.split(":");
  return `${model.join(":") || provider} gave the points for each criterion. Plain code added them up and compared the total with the pass mark.`;
}

/** The practice and exam results in this session, oldest first. */
function results(s: LearningSession): { what: string; how: string }[] {
  let lesson = 0;
  return s.trace.flatMap((e) => {
    if (e.kind !== "call" || e.status !== "ok") return [];
    if (e.intent === "practice.submit") {
      const { correct, total } = e.received as { correct: number; total: number };
      return [{ what: lesson++ ? "Practice, second lesson" : "Practice", how: `${correct} of ${total} right` }];
    }
    if (e.intent === "assessment.grade") {
      const { result } = e.received as { result: { score: number; maxScore: number; status: "mastered" | "not_mastered" } };
      return [{ what: "Exam", how: `${result.score} of ${result.maxScore}, ${statusLabel(result.status).toLowerCase()}` }];
    }
    return [];
  });
}

/** Learning Passport: what VerifyLab signed, how it was marked and how anyone can check it. */
export default async function PassportPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSession((await params).id);
  if (!s) notFound();
  const { result, signature, provenance } = s.passport;
  const name = findCompetency(s.competency.id)?.short ?? s.competency.title;

  if (!result || !signature) {
    return (
      <main>
        <section className="band blue not-found">
          <Waves y={0.6} />
          <div className="wrap">
            <h1>Nothing signed yet.</h1>
            <p className="lede">This Passport is for “{name}”. It gets its first stamp when VerifyLab has marked the exam. We could draw one ourselves, but that would rather miss the point.</p>
            <a className="btn" href={`/learn/${s.id}`}>
              Back to the lesson
            </a>
          </div>
        </section>
      </main>
    );
  }

  const publicKey = provenance?.publicKey ?? (await publishedKey(signature));
  return (
    <main className="passport">
      <section className="band blue hero">
        <Waves y={0.74} />
        <div className="wrap hero-grid">
          <div className="hero-words">
            <h1>
              {name}: {statusLabel(result.status).toLowerCase()}
            </h1>
            <p className="lede">VerifyLab asked the questions, marked the answers and signed the result. LearnSphere only carries it around.</p>
            {result.specimen && (
              <p>
                <b>This one is from the quick tour.</b> The answers were prepared, so it shows that the signature works, not that anybody knows this. The signed result says so too.
              </p>
            )}
            <div className="actions">
              <a className="btn" href={passportLink(VERIFYLAB_URL, { result, signature })}>
                Check it at VerifyLab
              </a>
              <CopyLink />
              <a className="btn quiet" href={`/passport/${s.id}/passport.json`} download={`learning-passport-${s.competency.id}.json`}>
                Download the file
              </a>
            </div>
            <p className="small">Whoever has this link can also read the answers, in the trace at the bottom.</p>
          </div>
          {publicKey ? (
            <ForgePassport
              passport={{ result, signature, publicKey }}
              note={result.specimen ? "Specimen issued by VerifyLab" : "Issued by VerifyLab"}
              invite={{ bold: "This one is genuine.", text: "Move the slider and see how long that lasts." }}
            />
          ) : (
            <p className="problem">VerifyLab isn’t answering right now, so we can’t fetch the key that checks this Passport. Reload the page in a minute.</p>
          )}
        </div>
      </section>

      <section className="band">
        <div className="wrap two">
          <div className="band-head">
            <h2>How it was marked</h2>
            <p className="lede">
              {result.score} of {result.maxScore} points on {formatDate(result.issuedAt)}. It takes {result.threshold} to pass.
            </p>
            <p>{result.reasoning}</p>
            {result.gaps.length > 0 && (
              <>
                <h3>Still to learn</h3>
                <ul>
                  {result.gaps.map((gap) => (
                    <li key={gap}>{gap}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="small muted">{markedBy(result.gradedBy)}</p>
          </div>
          <ul className="marks">
            {result.rubric.map((c) => (
              <li key={c.criterion}>
                <h3>{c.criterion}</h3>
                <b>
                  {c.points} of {c.maxPoints}
                </b>
                <meter min={0} max={c.maxPoints} value={c.points} aria-label={`${c.points} of ${c.maxPoints} points`} />
                <p>{c.reasoning}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band ruled">
        <div className="wrap two">
          <div className="band-head">
            <h2>Don’t take our word for it</h2>
            <p className="lede">The stamp on the card is not a picture. Your browser checked VerifyLab’s signature when you opened this page. You can check it without us, too.</p>
            <ul className="offers">
              <li>
                <h3>At the examiner’s</h3>
                “Check it at VerifyLab” puts this Passport on their desk. It travels inside the link, so it isn’t uploaded.
              </li>
              <li>
                <h3>On your own computer</h3>
                Download the file, then run <code>npm run verify-passport -- passport.json</code> from our repository. It needs VerifyLab’s public key and nothing from LearnSphere.
              </li>
              {s.passport.credential && (
                <li>
                  <h3>With somebody else’s software</h3>
                  The file also holds a W3C Verifiable Credential, signed with <code>eddsa-jcs-2022</code>.
                </li>
              )}
            </ul>
            <p className="small muted">The two lines at the bottom of the card have check digits, like those on a travel passport. Check digits catch typing errors. The signature catches liars.</p>
          </div>
          {provenance && (
            <div>
              <h3>What LearnSphere checked before it accepted this</h3>
              <ul className="checked">
                {provenance.checks.map((c) => (
                  <li key={c.name} data-ok={c.ok}>
                    {c.name}
                  </li>
                ))}
              </ul>
              <dl className="facts">
                <div>
                  <dt>Signed with key</dt>
                  <dd>
                    <code>{signature.keyId}</code>
                  </dd>
                </div>
                <div>
                  <dt>Ed25519 signature</dt>
                  <dd>
                    <code>{signature.value}</code>
                  </dd>
                </div>
                <div>
                  <dt>Checked at</dt>
                  <dd>{provenance.checkedAt.replace("T", " ").slice(0, 16)} UTC</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </section>

      <section className="band ruled">
        <div className="wrap two">
          <div className="band-head">
            <h2>How it went</h2>
            <dl className="went">
              {results(s).map((r, i) => (
                <div key={i}>
                  <dt>{r.what}</dt>
                  <dd>{r.how}</dd>
                </div>
              ))}
            </dl>
            {s.stage !== "done" && (
              <p>
                There is a second lesson waiting. <a href={`/learn/${s.id}`}>Have another go</a>
              </p>
            )}
          </div>
          <div>
            <h3>Agent Activity Trace</h3>
            <AgentTrace events={s.trace} />
          </div>
        </div>
      </section>
    </main>
  );
}
