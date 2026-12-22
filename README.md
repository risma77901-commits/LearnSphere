# LearnSphere

**Your AI tutor shouldn’t grade its own homework.** So ours doesn’t. One independent site teaches you, another
examines you, and neither can peek at the other’s notes. You leave with a signed Learning Passport that anyone can check.

| Site | Its only job |
|---|---|
| [LearnSphere](https://learn-sphere-ruddy-ten.vercel.app) | The one door for students. Its tutor calls the other two, writes down every word and keeps your Passport. |
| [OpenLab](https://learnsphere-openlab.vercel.app) | Teaches: lessons, simulations, practice questions. Keeps the answer key to itself. |
| [VerifyLab](https://learnsphere-verifylab.vercel.app) | Only grades: asks new questions, marks them in the open and signs the result. |

![LearnSphere’s home page. On the right, a Learning Passport whose score was changed to 12 out of 12. A red stamp says “Not genuine”.](docs/images/home.png)

Three topics so far, for first-year students and anyone who is curious: plates and earthquakes, natural selection, samples and claims.
No login, no cost. Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com).

## Try it in three minutes

1. **Forge a Passport.** Open [LearnSphere](https://learn-sphere-ruddy-ten.vercel.app) and drag the score to 12. Your browser checks VerifyLab’s signature after every move, and it isn’t fooled.
2. **Fail an exam.** Press *Quick tour, answers included*, play with the simulation, hand in the practice, then choose the weak answer. VerifyLab says “not yet”, and LearnSphere orders a second lesson by itself. Now choose the strong one.
3. **Read their mail.** Next to the lesson is a log of what the three sites said to each other. Open any line to see the exact message and whose key signed it.
4. **Ask the examiner.** Open *🤖 Ask LearnSphere* and say “Ask VerifyLab whether my Passport result is genuine”. A card asks for your consent before VerifyLab’s agent may run in your browser.

| | |
|---|---|
| ![A lesson: OpenLab’s earthquake simulation, with the log of the agents’ messages next to it.](docs/images/lesson.png) | ![VerifyLab’s desk: a pasted passport is genuine and in the register.](docs/images/desk.png) |

## How it works

```mermaid
sequenceDiagram
    actor S as Student
    participant L as LearnSphere (one door)
    participant O as OpenLab (teaches)
    participant V as VerifyLab (grades)
    S->>L: picks a topic
    L->>O: activity.request
    O-->>L: lesson, simulation, questions without the answers
    S->>L: practice answers
    L->>O: practice.submit
    O-->>L: how many were right, and why
    L->>V: assessment.scenarios (topic and a short summary, nothing else)
    V-->>L: new questions and the rubric
    S->>L: exam answers
    L->>V: assessment.grade
    V-->>L: a signed result
    Note over L: checks the signature first
    alt mastered
        L->>S: Learning Passport
    else not yet
        L->>O: activity.request (second lesson, about the gaps)
    end
```

The separation is in the code, not in a promise:

| | LearnSphere | OpenLab | VerifyLab |
|---|---|---|---|
| The answer key | Never | **Keeps it** | Never |
| Your practice answers | Passes them on | **Checks them** | Only the score |
| Your exam answers | Passes them on | Only what you missed | **Grades them** |
| The examiner’s marking notes | Never | Never | **Keeps them** |
| The key that signs results | Public half | Public half | **Private half** |
| Your name | Never asked | Never asked | Never asked |

- VerifyLab’s request schemas are strict. A message with an answer key in it is refused, and [VerifyLab’s page](https://learnsphere-verifylab.vercel.app) has a button that tries.
- Every reply is signed. LearnSphere ignores one that doesn’t fit a key on the sender’s own card.
- The verdict is arithmetic. An AI model gives points per criterion, and code compares the total with the pass mark. A model can’t decide that you passed.
- A Passport is also a [W3C Verifiable Credential](https://www.w3.org/TR/vc-data-model-2.0/) with an [`eddsa-jcs-2022`](https://www.w3.org/TR/vc-di-eddsa/) proof, issued by `did:web:learnsphere-verifylab.vercel.app`. Software that has never heard of us can check it.

Why bother? Language models [score their own writing higher](https://arxiv.org/abs/2404.13076), and more learning platforms go together with
[more mental clutter and tool fatigue](https://doi.org/10.1371/journal.pone.0347566). So the jobs are split, and the agents do the walking.

## Three open agentic websites

Each site follows the [Worldwide Agentic Web MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) (Profile 0.3) on its own:

| The spec asks for | Here |
|---|---|
| A public `agent-manifest.json` and a resolved agent network in JSON, readable from other sites | `/agent-manifest.json` on each site, then [`/learnsphere_tutor.network.json`](https://learn-sphere-ruddy-ten.vercel.app/learnsphere_tutor.network.json), [`/openlab_guide.network.json`](https://learnsphere-openlab.vercel.app/openlab_guide.network.json), [`/verifylab_assessor.network.json`](https://learnsphere-verifylab.vercel.app/verifylab_assessor.network.json). Sources: `apps/<site>/agent` |
| A runtime that runs the network in the browser | `/runtime/`, the reference runtime, unchanged (`vendor/agentify-website`) |
| An interface to talk to it | The *🤖 Ask …* drawer on every page |
| Settings for the model and the key | *⚙ AI model settings* in the drawer. By default LearnSphere pays for a free router, `/api/llm/v1`. A visitor’s own key goes to the router they choose and nowhere else |
| Agents that can do things on the site | LearnSphere: `get_learning_state`, `start_learning`, `submit_practice`, `submit_essays` (the last two ask you first). OpenLab: `get_learning_material`. VerifyLab: `get_rubric`, `verify_assessment` |
| Agents that work with other sites, with consent | The tutor lists `…/openlab_guide` and `…/verifylab_assessor` as tools. After you allow it on a card, the partner’s network runs in your browser, and its reads run in a hidden frame on the partner’s own site |
| Secrets that stay home | Answer keys, marking notes and private keys never leave their servers. Everything in the published files is meant to be public |

Any agentic website may call OpenLab’s and VerifyLab’s agents. `verify_assessment` answers whoever holds a result’s signature, so another tutor can check our Passports too.

To check a site the way the judges can, use the spec’s own checker:

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web && cd agentic-web
node conformance/check_site.mjs https://learn-sphere-ruddy-ten.vercel.app
```

## Bring your own lab or examiner

LearnSphere cares about the contract, not about who is behind it. **[docs/PEERS.md](docs/PEERS.md)** explains how a museum could teach here, or an exam board could grade. In the box:

| Tool | What it does |
|---|---|
| `npm run check-peer -- https://museum.example` | Sends a site real messages and says whether LearnSphere could work with it |
| `npm run verify-passport -- passport.json` | Checks a Passport on your own computer. One file, no dependencies |
| `npm run tiny-lab` | A complete second lab in one file, to copy from |
| `packages/protocol` | Schemas, signatures, credentials and the agent endpoint, in TypeScript |

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. Nothing else is needed: data stays in memory, each site makes a temporary key, and a keyword check marks the exams.
It tells you when it does, because it only looks for words and doesn’t understand your explanation.

- **An AI examiner:** put `GEMINI_API_KEY` or `GROQ_API_KEY` (both have a free tier) in `apps/verifylab/.env.local`. VerifyLab tries Gemini, then Groq, then Claude, then keywords, and signs the name of whoever did the marking into the result.
- **The assistant in the drawer:** put `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `GEMINI_API_KEY`, `MISTRAL_API_KEY` or `OPENROUTER_API_KEY` in `apps/learnsphere/.env.local`, or paste your own key in *⚙ AI model settings*.
- **Keys that survive a restart:** `npm run keys`.

Every setting is explained in the `.env.example` files. To put it online for free, follow **[DEPLOY.md](DEPLOY.md)**.

| Command | What it does |
|---|---|
| `npm test` | Unit tests: signatures, credentials, lessons, exams |
| `npm run typecheck` | TypeScript, everywhere |
| `npm run build` | Builds the three sites, agent files included |
| [`tests/e2e`](tests/e2e/README.md) | The whole story in a real browser, with buttons and through the assistant |

The scripts and tests need Node 22.18 or newer. The sites run on Node 20.9 too.

## The protocol

Behind the pages, the sites talk server to server. `GET /.well-known/agent.json` returns a site’s **card**: its id, address, public keys and what it can do.
`POST /api/agent` takes one **message**:

```json
{
  "protocol": "learnsphere-agent/0.2",
  "messageId": "msg_5f0c2a9be1d34c77",
  "from": "learnsphere",
  "to": "verifylab",
  "intent": "assessment.scenarios",
  "reason": "Practice done; ask the independent evaluator for new transfer scenarios.",
  "sentAt": "2026-12-22T10:00:00.000Z",
  "payload": {
    "competency": { "id": "geo.plate-quake.01", "title": "Explain how plate movement relates to earthquake types" },
    "activitySummary": {
      "activityId": "act_…", "level": "initial", "topicsCovered": ["…"], "statesExplored": ["convergent"],
      "practiceScore": { "correct": 2, "total": 3 }
    }
  }
}
```

The reply carries a payload and an Ed25519 signature over its canonical JSON ([RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)). `reason` is written for people: it is what the log shows.

| Intent | To | Ask | Answer |
|---|---|---|---|
| `activity.request` | a lab | the topic, and the gaps if this is a second lesson | a lesson, a simulation, practice questions |
| `practice.submit` | a lab | the student’s answers | how many were right, with explanations |
| `assessment.scenarios` | an examiner | the topic and a summary of what was practised | one or two new questions, and the rubric |
| `assessment.grade` | an examiner | the student’s answers | the signed result, also as a credential |

The assistant uses the same session API as the buttons on the page, so a lesson looks the same in the log either way.

## Where things are

```
apps/learnsphere     home, lesson, Passport; lib/orchestrator.ts runs the story above
apps/openlab         lessons and answer keys in lib/lessons.ts, simulations in components/sims
apps/verifylab       exams and marking notes in lib/exams.ts, graders in lib/, the desk that checks Passports
apps/*/agent         each site’s agent network, manifest and actions
packages/protocol    messages, signatures, credentials, storage
packages/ui          the shared look: the Passport, seals, engravings, header and footer
scripts              check-peer, verify-passport, keys, the build of the agent files
examples             tiny-lab, a lab in one file
vendor               the reference runtime and tools from cognizant-ai-labs/agentic-web (Apache-2.0)
```

Built with Next.js 16, React 19, TypeScript and zod. Storage is Upstash Redis, or memory on your computer.

## What a Passport doesn’t say

- **It isn’t an official qualification.** It is evidence of one exam on one topic.
- **It doesn’t say who sat the exam.** We never ask, so we can’t tell. Whoever has the link to a session can open it.
- **AI examiners make mistakes.** That is why the rubric, the points and the reasons are all in the open.
- **This repository is public**, so the answer keys and marking notes can be read here. The sites never send them. A real lab would keep them in a private place, and so should you.
- **The exams come from a small bank:** three written questions per topic, plus a specimen for the tour. Results from the specimen say so, inside the signature.
