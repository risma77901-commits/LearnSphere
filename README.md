# LearnSphere — Open Agentic Web MVP

Three independent websites that talk to each other through a simple JSON protocol:

| App | Local port | Role |
|---|---|---|
| `apps/learnsphere` | 3000 | **Coordinator**. The only student UI. Orchestrates the other agents, shows the Agent Activity Trace, and keeps the Learning Passport. |
| `apps/openlab` | 3001 | **Content provider**. Learning material, a plate-boundary slider simulation (`/sim`), and practice questions with answer keys (never shared). |
| `apps/verifylab` | 3002 | **Independent evaluator**. Creates 1–2 new transfer scenarios, grades essays against a rubric, and signs the result (Ed25519). |
| `packages/protocol` | – | Shared schemas (zod), message envelope, agent card, canonical JSON, signing/verification, storage. |

Stack: Next.js 16 (App Router) + TypeScript + zod, npm workspaces. Every service can run on a free plan: Vercel Hobby, Upstash Redis, and the Gemini/Groq free tiers. No login.

## Run locally

```bash
npm install
npm run dev          # starts all three apps
```

Open http://localhost:3000, pick the competency, and follow the flow. Locally nothing else is required: data is kept in memory, each agent creates a temporary signing key, and essays are graded by the keyword stub.

Optional: `npm run keys` writes a fixed Ed25519 key for each agent into `apps/<agent>/.env.local`.

Other commands: `npm run typecheck`, `npm run build`.

### VerifyLab essay grader (free)

Configure in `apps/verifylab/.env.local` (see `.env.example`):

```bash
VERIFYLAB_GRADER=auto      # auto | gemini | groq | claude | stub
GEMINI_API_KEY=...         # free: https://aistudio.google.com/apikey
GROQ_API_KEY=...           # free: https://console.groq.com/keys (backup)
# ANTHROPIC_API_KEY=...    # optional, paid
```

- `auto` tries every provider that has a key, in order Gemini → Groq → Claude. If all of them fail (quota, network), VerifyLab uses the keyword stub, so the demo never gets stuck.
- All providers share the same prompt and output schema (`lib/grading-prompt.ts`).
- Mastered / Not yet mastered is computed in code from the rubric score and threshold, not decided by the model.
- The grader that was used is recorded in `gradedBy` (covered by the signature) and shown on the Passport.

### Storage

If `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are set, data is stored in Upstash Redis (free). Otherwise it is kept in memory (fine for local use).
Each app reports its status at `/api/health`.

## Demo flow

1. The student picks the competency *"Explain how plate movement relates to earthquake types"*.
2. LearnSphere → OpenLab `activity.request` (level `initial`) → material, simulation URL, practice questions.
3. The student uses the simulation (embedded in an iframe; interactions are sent via `postMessage`) and answers the practice questions.
4. LearnSphere → OpenLab `practice.submit` → practice result (checked by OpenLab with its own answer keys).
5. LearnSphere → VerifyLab `assessment.scenarios` with **only** the competency + an activity summary
   (`ActivitySummary` is `.strict()`: extra fields such as answer keys are rejected).
6. The student writes essays → LearnSphere → VerifyLab `assessment.grade` → result + rubric + reasoning + signature.
7. LearnSphere verifies provenance (public key from VerifyLab's agent card, keyId, signature, assessor, assessmentId).
8. The Passport is updated: **Mastered** or **Not yet mastered**.
9. **Autonomous decision**: if not mastered, LearnSphere immediately sends OpenLab an `activity.request` at level `remedial`
   with the `gaps` reported by VerifyLab, and steps 3–8 repeat.

Every step is recorded in the **Agent Activity Trace** (right panel of `/learn/<id>`, and on the Passport). "Show exchanged data" on each call reveals exactly what was sent and received.

## Protocol (`packages/protocol`)

- **Agent card**: `GET /.well-known/agent.json` on every site — id, endpoint, supported intents, public keys, policies.
- **Endpoint**: `POST /api/agent` accepts an `AgentMessage`:

```json
{
  "protocol": "learnsphere-agent/0.1",
  "messageId": "msg_ab12cd34",
  "from": "learnsphere",
  "to": "verifylab",
  "intent": "assessment.scenarios",
  "reason": "Practice done; ask the independent evaluator for new transfer scenarios.",
  "sentAt": "2026-12-09T10:00:00.000Z",
  "payload": { "competency": { "...": "..." }, "activitySummary": { "...": "..." } }
}
```

- An `AgentReply` carries `status`, `payload`, and a `signature` (Ed25519 over `canonicalJson(payload)`).
  For `assessment.grade` the payload is `{ result, signature }`; the signature over `result` is what the Passport stores.
- Intents & schemas: see `IntentSchemas` in `packages/protocol/src/schemas.ts`.

| Intent | From → To | Request | Response |
|---|---|---|---|
| `activity.request` | LearnSphere → OpenLab | `ActivityRequest` | `ActivityResponse` |
| `practice.submit` | LearnSphere → OpenLab | `PracticeSubmit` | `PracticeResult` |
| `assessment.scenarios` | LearnSphere → VerifyLab | `ScenarioRequest` | `ScenarioResponse` |
| `assessment.grade` | LearnSphere → VerifyLab | `GradeRequest` | `SignedAssessmentResult` |

Client components import from `@learnsphere/protocol/shared` (no `node:crypto`); server code imports from `@learnsphere/protocol`.

## Folder structure

```
packages/protocol/src/
  constants.ts      protocol version, competency list
  schemas.ts        all zod schemas + agent card
  canonical.ts      canonical JSON for signing
  signing.ts        Ed25519 keys, sign/verify
  messaging.ts      fetchAgentCard, sendAgentMessage
  server.ts         handleAgentRequest (agent endpoint router)
  store.ts          storage: Upstash Redis or memory
apps/learnsphere/
  lib/orchestrator.ts   core flow + autonomous remedial decision + provenance check
  lib/store.ts          sessions + trace (via createStore)
  components/AgentTrace.tsx, components/LearnView.tsx
  app/learn/[id], app/passport/[id], app/api/session/...
apps/openlab/
  lib/content.ts    material, questions, ANSWER KEYS (private)
  app/sim/page.tsx  slider simulation
apps/verifylab/
  lib/scenarios.ts      transfer scenario bank
  lib/grader.ts         rubric scores, threshold, gaps; stub as fallback
  lib/grading-prompt.ts shared prompt + output schema
  lib/providers/        gemini.ts, groq.ts, claude.ts + selection order
  lib/rubric.ts         public rubric
scripts/gen-keys.mjs
```

## Deploy (free)

Follow **[DEPLOY.md](DEPLOY.md)**: GitHub + Vercel Hobby (3 projects) + Upstash Redis + Gemini/Groq free tier.

## Next steps

- Dynamic scenario generation in VerifyLab (it currently picks from a bank).
