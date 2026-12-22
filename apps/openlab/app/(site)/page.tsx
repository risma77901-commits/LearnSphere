import { COMPETENCIES, PROTOCOL_VERSION, siteUrls } from "@learnsphere/protocol";
import { Waves } from "@learnsphere/ui";
import { Lab } from "@/components/Lab";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function Home() {
  const example = COMPETENCIES[1];
  return (
    <main>
      <section className="band green lab-band" id="lab">
        <Waves y={0.3} />
        <div className="wrap">
          <Lab sims={COMPETENCIES.map(({ picture, short, teaser }) => ({ picture, short, teaser }))}>
            <h1>Things to poke until they make sense</h1>
            <p className="lede">Break the ground, hunt the beetles, poll the town. LearnSphere&apos;s tutor borrows these for its lessons, and your site can too.</p>
          </Lab>
        </div>
      </section>

      <section className="band" id="embed">
        <div className="wrap two">
          <div className="band-head">
            <h2>Put one on your page</h2>
            <p className="lede">Each simulation has an address of its own, without our header and without tracking. It is free to embed, with no key and no sign-up.</p>
            <p>If you listen for messages, you also hear what your students found: which states they tried, and what they saw there. That is how LearnSphere knows that somebody has tried pale sand but not dark lava.</p>
          </div>
          <figure className="code">
            <figcaption>HTML, with the optional listener</figcaption>
            <pre>
              <code>{`<iframe id="lab" title="${example.short}"
  src="${SELF_URL}/sim/${example.picture}"
  style="width: 100%; height: 900px; border: 0"></iframe>

<script>
  addEventListener("message", (e) => {
    if (e.origin !== "${new URL(SELF_URL).origin}") return;
    if (e.data.type === "openlab.sim.size")
      lab.style.height = e.data.height + "px";
    if (e.data.type === "openlab.sim.interaction")
      console.log(e.data.data);
      // { state: "dark-ground",
      //   observation: "After 10 generations the average
      //                 beetle went from 47% to 88% dark",
      //   at: "2026-12-22T09:00:00.000Z" }
  });
</script>`}</code>
            </pre>
          </figure>
        </div>
      </section>

      <section className="band ruled">
        <div className="wrap">
          <div className="band-head">
            <h2>What leaves the lab, and what doesn&apos;t</h2>
          </div>
          <div className="shares">
            <div>
              <h3>We share</h3>
              <ul>
                <li>The lesson, the simulation and the practice questions</li>
                <li>Which answers were right, and a note on why, after a student has answered</li>
                <li>A second lesson aimed at whatever the examiner found missing</li>
              </ul>
            </div>
            <div>
              <h3>We keep</h3>
              <ul>
                <li>The answer key. It isn&apos;t in our web pages, our agent&apos;s tools or our replies to LearnSphere</li>
                <li>Our opinion on the exam. VerifyLab marks that without us</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="band ruled" id="developers">
        <div className="wrap two">
          <div className="band-head">
            <h2>Order a lesson by message</h2>
            <p className="lede">Agents talk to one endpoint. Every reply is signed, so the caller can tell it came from here.</p>
            <dl className="facts">
              <div>
                <dt>Endpoint</dt>
                <dd>
                  <code>POST {SELF_URL}/api/agent</code>
                </dd>
              </div>
              <div>
                <dt>Intents</dt>
                <dd>
                  <code>activity.request</code>, <code>practice.submit</code>
                </dd>
              </div>
              <div>
                <dt>Key id</dt>
                <dd>
                  <code>{keys().keyId}</code>
                </dd>
              </div>
            </dl>
            <p>
              Assistants in a browser can use OpenLab too, through the <a href="/agent-manifest.json">agent manifest</a> and the visitor&apos;s consent. The visitor&apos;s own page asks first, as you can see on <a href={siteUrls().learnsphere}>LearnSphere</a>.
            </p>
          </div>
          <figure className="code">
            <figcaption>A second lesson, after a missed exam</figcaption>
            <pre>
              <code>{`{
  "protocol": "${PROTOCOL_VERSION}",
  "messageId": "msg_7c1e42aa",
  "from": "learnsphere",
  "to": "openlab",
  "intent": "activity.request",
  "reason": "Automatic remedial to close the gaps",
  "sentAt": "2026-12-22T09:00:00.000Z",
  "payload": {
    "competency": {
      "id": "${example.id}",
      "title": "${example.title}"
    },
    "level": "remedial",
    "gaps": ["Says beetles darken because they need to"]
  }
}`}</code>
            </pre>
          </figure>
        </div>
      </section>
    </main>
  );
}
