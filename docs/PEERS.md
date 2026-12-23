# Bring your own lab or examiner

LearnSphere is one door to two kinds of sites: **labs**, which teach, and **examiners**, which grade.
OpenLab and VerifyLab are ours. Yours can take the place of either one. A museum could teach here, and an
exam board could grade.

The rule behind everything: **who teaches doesn't grade, and who grades doesn't teach.** The messages below
are shaped so that neither side can receive what it shouldn't have.

- [What your site needs](#what-your-site-needs)
- [Be a lab](#be-a-lab)
- [Be an examiner](#be-an-examiner)
- [Check it, then connect it](#check-it-then-connect-it)
- [Just check Passports](#just-check-passports)
- [Join the agentic web too](#join-the-agentic-web-too)

## What your site needs

1. **An agent card** at `/.well-known/agent.json`:

   ```json
   {
     "protocol": "learnsphere-agent/0.2",
     "id": "city-museum",
     "name": "City Museum",
     "description": "Lessons from our collection.",
     "url": "https://museum.example",
     "endpoint": "https://museum.example/api/agent",
     "intents": ["activity.request", "practice.submit"],
     "publicKeys": [{ "keyId": "city-museum-1", "alg": "Ed25519", "publicKey": "<SPKI DER, base64>" }],
     "policies": ["We never share answer keys."]
   }
   ```

2. **One endpoint** that takes an `AgentMessage` by `POST` and answers with an `AgentReply`. LearnSphere sends:

   ```json
   {
     "protocol": "learnsphere-agent/0.2",
     "messageId": "msg_4be1…",
     "from": "learnsphere",
     "to": "city-museum",
     "intent": "activity.request",
     "reason": "Student picked a competency; needs material + a simulation from the content provider.",
     "sentAt": "2026-12-22T09:00:00.000Z",
     "payload": { "competency": { "id": "bio.selection.01", "title": "…" }, "level": "initial", "gaps": [] }
   }
   ```

   and expects:

   ```json
   {
     "protocol": "learnsphere-agent/0.2",
     "messageId": "msg_77c0…",
     "inReplyTo": "msg_4be1…",
     "from": "city-museum",
     "status": "ok",
     "sentAt": "2026-12-22T09:00:00.300Z",
     "payload": { "…": "…" },
     "signature": { "alg": "Ed25519", "keyId": "city-museum-1", "value": "<base64>" }
   }
   ```

   To say no, answer with `"status": "error"`, `"payload": null` and `"error": { "code", "message" }`.

3. **A signature on every reply.** Sign the payload's canonical JSON: keys sorted, no spaces, UTF-8
   ([RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)), with the Ed25519 key on your card. LearnSphere throws away a reply whose
   signature doesn't fit.

If you write TypeScript, `packages/protocol` does all three. This is a whole lab endpoint in Next.js:

```ts
import { handleAgentRequest, loadAgentKeys } from "@learnsphere/protocol";

export async function POST(req: Request) {
  return handleAgentRequest(req, "city-museum", loadAgentKeys("city-museum"), {
    "activity.request": (request) => makeLesson(request),
    "practice.submit": (answers) => checkPractice(answers),
  });
}
```

[`examples/tiny-lab.mts`](../examples/tiny-lab.mts) is a complete lab in one file, simulation included. Run it with `npm run tiny-lab`.

The exact shapes are the zod schemas in [`packages/protocol/src/schemas.ts`](../packages/protocol/src/schemas.ts). They are the contract; the tables below are a summary.

## Be a lab

| Message | You get | You answer |
|---|---|---|
| `activity.request` | The competency, `level` (`initial` or `remedial`) and, for a second lesson, the `gaps` the examiner found | A title, material in Markdown, a simulation to embed and practice questions |
| `practice.submit` | The student's answers, and what they tried in the simulation | How many were right, and an explanation for every question |

Three things to know:

- **Keep the answer key.** The lesson you send must not contain it. Explain after the student has answered.
- **Your simulation runs in a frame** on LearnSphere's page, so allow framing. It may tell the page what the student saw, with
  `window.parent.postMessage(message, "*")`:

  | Message | Meaning |
  |---|---|
  | `{ "type": "openlab.sim.interaction", "data": { "state": "dark-ground", "observation": "…", "at": "<ISO time>" } }` | The student tried one of the `states` you listed. The page ticks it off. |
  | `{ "type": "openlab.sim.size", "height": 640 }` | How tall the frame should be, in CSS pixels |

- **You get the gaps, not the grade.** That is on purpose.

## Be an examiner

| Message | You get | You answer |
|---|---|---|
| `assessment.scenarios` | The competency, and a short summary: topics covered, simulation states tried, practice score | One or two questions about something new, and your public rubric |
| `assessment.grade` | The answers to your questions | `{ result, signature }`, and a W3C credential if you like |

Five things to know:

- **Refuse anything extra.** A request may hold the competency and the summary. If there is an answer key in it, or a name, send it back.
- **Sign the result itself**, not only the reply. That signature is what the Passport shows to the rest of the world.
- **One exam, one result.** If you are asked to grade the same `assessmentId` again, return what you returned before.
- **The verdict follows from the score.** `status` is `mastered` when `score` reaches `threshold`, and never otherwise.
- **The quick tour asks for a specimen.** Its request also has `"specimen": true`, because the tour comes with prepared answers. Use a question that no real exam uses and put `"specimen": true` in the result, or refuse.

## Check it, then connect it

```bash
npm install
npm run check-peer -- https://museum.example
```

It reads your card, sends the messages above and looks at what comes back: the shapes, the signatures, whether the answer key slipped into the lesson, whether an
examiner refuses one, whether a useless answer fails. It needs Node 22.18 or newer. Exit code 0 means ready.

Then point your own LearnSphere at it and redeploy:

| To replace | Set in the LearnSphere project |
|---|---|
| OpenLab | `OPENLAB_URL=https://museum.example` |
| VerifyLab | `VERIFYLAB_URL=https://exams.example` |

The topics are listed in [`packages/protocol/src/constants.ts`](../packages/protocol/src/constants.ts). The pages call their partners OpenLab and VerifyLab;
those are plain texts in `apps/learnsphere`, so change them to fit.

## Just check Passports

You don't need an account, an API key or our permission. Pick what suits you:

- **On a page:** paste or drop the file at [VerifyLab's desk](https://learnsphere-verifylab.vercel.app/#check). The check runs in your browser.
- **On your computer:** `npm run verify-passport -- passport.json`, or copy the one file [`scripts/verify-passport.mjs`](../scripts/verify-passport.mjs). It has no dependencies, and with `--key` it needs no network.
- **In your own code:** the signature covers the canonical JSON of `result`. VerifyLab's page shows the 20 lines it takes.
- **With credential software:** the file also holds a [W3C Verifiable Credential 2.0](https://www.w3.org/TR/vc-data-model-2.0/) with an [`eddsa-jcs-2022`](https://www.w3.org/TR/vc-di-eddsa/) proof. The issuer is `did:web:learnsphere-verifylab.vercel.app`.
- **From another agent:** VerifyLab's network `https://learnsphere-verifylab.vercel.app/verifylab_assessor` offers `verify_assessment` to every site.

A Learning Passport is evidence of one exam on one topic. It is not an official qualification.

## Join the agentic web too

The messages above run between servers. Each of our sites is also an open agentic website under the
[Worldwide Agentic Web MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md): it publishes an agent network that a visitor's
browser can run, and LearnSphere's tutor can ask yours, after the visitor agrees. To do the same, publish `agent-manifest.json` and
`<network>.network.json`, then add your network's address to the `tools` in
[`learnsphere_tutor.hocon`](../apps/learnsphere/agent/learnsphere_tutor.hocon) and your origin to `allowed_peers` in
[`agent-manifest.json`](../apps/learnsphere/agent/agent-manifest.json). `apps/openlab/agent` is a complete small example.
