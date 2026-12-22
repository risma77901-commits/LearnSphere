import { COMPETENCIES, REPOSITORY_URL } from "@learnsphere/protocol/shared";
import { AgentMark, Engraving, Waves } from "@learnsphere/ui";
import { AgentTrace } from "@/components/AgentTrace";
import { HeroPassport } from "@/components/HeroPassport";
import { RecentSessions } from "@/components/RecentSessions";
import { StartLesson } from "@/components/StartLesson";
import { EXAMPLE_TRACE } from "@/lib/example-trace";

/** Who sees what. The strict message schemas in packages/protocol enforce the last two columns. */
const SEES: { what: string; learnsphere: string; openlab: string; verifylab: string; owner?: "learnsphere" | "openlab" | "verifylab" }[] = [
  { what: "The answer key", learnsphere: "Never", openlab: "Keeps it", verifylab: "Never", owner: "openlab" },
  { what: "Your practice answers", learnsphere: "Passes them on", openlab: "Checks them", verifylab: "Only the score", owner: "openlab" },
  { what: "Your exam answers", learnsphere: "Passes them on", openlab: "Only what you missed", verifylab: "Grades them", owner: "verifylab" },
  { what: "The examiner’s marking notes", learnsphere: "Never", openlab: "Never", verifylab: "Keeps them", owner: "verifylab" },
  { what: "The key that signs results", learnsphere: "Public half", openlab: "Public half", verifylab: "Private half", owner: "verifylab" },
  { what: "Your name", learnsphere: "Never asked", openlab: "Never asked", verifylab: "Never asked" },
];

export default function Home() {
  return (
    <main>
      <section className="band blue hero">
        <Waves y={0.74} />
        <div className="wrap hero-grid">
          <div className="hero-words">
            <h1>Your AI tutor shouldn’t grade its own homework.</h1>
            <p className="lede">So ours doesn’t. One independent site teaches you, another examines you, and neither can peek at the other’s notes. You leave with a signed Learning Passport that anyone can check.</p>
            <div className="actions">
              <a className="btn" href="#lessons">
                Start a lesson
              </a>
              <StartLesson competencyId="geo.plate-quake.01" tour className="btn quiet">
                Quick tour, answers included
              </StartLesson>
            </div>
          </div>
          <HeroPassport />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="band-head">
            <h2>Split the jobs, keep one door</h2>
          </div>
          <div className="reasons">
            <div>
              <h3>AI graders go easy on their own writing</h3>
              <p>Language models recognise text they wrote themselves and score it higher, even when human readers see no difference. A tutor that helps with your answer and then marks it is marking its own handwriting.</p>
              <p className="source">
                <a href="https://arxiv.org/abs/2404.13076">Panickssery, Bowman and Feng, NeurIPS 2024</a>
              </p>
            </div>
            <div>
              <h3>But nobody wants three more websites</h3>
              <p>In a study of 8,616 university students, using more learning platforms went together with more mental clutter and more tool fatigue. Sending you from site to site would fix one problem with another.</p>
              <p className="source">
                <a href="https://doi.org/10.1371/journal.pone.0347566">Qiu and others, PLOS ONE, 2026</a>
              </p>
            </div>
            <div>
              <h3>So the agents do the walking</h3>
              <p>You talk to one tutor. It calls the lab and the examiner for you, and they are separate websites with their own rules and their own keys. Here is what each of them gets to see.</p>
            </div>
          </div>
          <table className="sees">
            <thead>
              <tr>
                <td />
                <th scope="col">
                  <span className="by learnsphere">
                    <AgentMark agent="learnsphere" size={24} /> LearnSphere
                  </span>
                  <small>teaches with you</small>
                </th>
                <th scope="col">
                  <span className="by openlab">
                    <AgentMark agent="openlab" size={24} /> OpenLab
                  </span>
                  <small>makes the lessons</small>
                </th>
                <th scope="col">
                  <span className="by verifylab">
                    <AgentMark agent="verifylab" size={24} /> VerifyLab
                  </span>
                  <small>only grades</small>
                </th>
              </tr>
            </thead>
            <tbody>
              {SEES.map((row) => (
                <tr key={row.what}>
                  <th scope="row">{row.what}</th>
                  {(["learnsphere", "openlab", "verifylab"] as const).map((id) => (
                    <td key={id} data-site={id} data-owner={row.owner === id} data-never={row[id].startsWith("Never")}>
                      {row[id]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="band green" id="lessons">
        <Waves y={0.5} />
        <div className="wrap">
          <div className="band-head">
            <h2>Pick something to break, hunt or poll</h2>
            <p className="lede">Every lesson has a simulation to play with, a few practice questions and an exam about something you haven’t seen. OpenLab makes them. LearnSphere brings them to you.</p>
          </div>
          <div className="lessons">
            {COMPETENCIES.map((c) => (
              <article key={c.id}>
                <Engraving picture={c.picture} width={420} height={236} />
                <div>
                  <p className="small">{c.subject}</p>
                  <h3>{c.short}</h3>
                  <p>{c.teaser}</p>
                  <StartLesson competencyId={c.id}>Start this lesson</StartLesson>
                </div>
              </article>
            ))}
          </div>
          <RecentSessions />
        </div>
      </section>

      <section className="band" id="how">
        <div className="wrap how">
          <div className="band-head">
            <h2>Watch them talk behind your back</h2>
            <p className="lede">While you learn, LearnSphere’s agent calls the other two and writes down every word. This is a shortened example. In a lesson you see your own, live, next to your work.</p>
            <p>Open any row to read what was sent. The sixth one is our favourite: the examiner says “not yet”, and LearnSphere orders a second lesson by itself. No teacher had to notice, and no student had to ask.</p>
          </div>
          <AgentTrace events={EXAMPLE_TRACE} />
        </div>
      </section>

      <section className="band blue" id="developers">
        <Waves y={0.9} />
        <div className="wrap two">
          <div className="band-head">
            <h2>Bring your own lab or examiner</h2>
            <p className="lede">LearnSphere cares about the contract, not about who is behind it. A museum could teach here, and an exam board could grade.</p>
            <ul className="offers">
              <li>
                <h3>Teach</h3>
                Answer <code>activity.request</code> and <code>practice.submit</code>, and keep your answer key.
              </li>
              <li>
                <h3>Examine</h3>
                Answer <code>assessment.scenarios</code> and <code>assessment.grade</code>, and sign what you say.
              </li>
              <li>
                <h3>Or just check</h3>
                A Passport is a file with a signature, and a W3C Verifiable Credential too. You need VerifyLab’s public key and no permission from us.
              </li>
            </ul>
            <div className="actions">
              <a className="btn" href={`${REPOSITORY_URL}/blob/main/docs/PEERS.md`}>
                Read the guide
              </a>
              <a className="btn quiet" href="/agent-manifest.json">
                See our agent manifest
              </a>
            </div>
          </div>
          <figure className="code">
            <figcaption>Does your site keep the contract? Ask before you connect it</figcaption>
            <pre tabIndex={0}>
              <code>{`$ npm run check-peer -- https://examiner.example

  ok   agent card: valid, 1 public key
  ok   teaches or examines, not both
  ok   refuses a request with an answer key in it
  ok   students can read how it is marked
  ok   a useless answer doesn't pass
  ok   asking twice gives the same result
  …
Ready to connect.

$ npm run verify-passport -- passport.json

Genuine. Signed by VerifyLab on 22 Dec 2026.
  Explain how natural selection changes a population
  10 of 12 points, mastered (8 needed)`}</code>
            </pre>
          </figure>
        </div>
      </section>
    </main>
  );
}
