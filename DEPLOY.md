# Put it online for free (3 sites)

Result: three public HTTPS sites that anyone can open at any time, at no cost.

- [First time](#0-one-time-setup)
- [Updating a running deployment](#updating-a-running-deployment)
- [Common problems](#common-problems)

| Service | Used for | Cost |
|---|---|---|
| **GitHub** | Hosts the code; Vercel deploys from it | Free |
| **Vercel (Hobby)** | Hosts the 3 Next.js apps, each on its own `*.vercel.app` domain | Free |
| **Upstash Redis** | Stores sessions, Passports, activities, assessments for 120 days (one shared database) | Free (500K commands/month, 250 MB) |
| **Google AI Studio (Gemini)** | Main essay grader in VerifyLab | Free tier (per-minute/per-day limits) |
| **Groq** *(optional, recommended)* | Backup grader if the Gemini quota runs out | Free tier |

If every AI grader fails, VerifyLab falls back to a keyword check and says so on the result, so the demo never gets stuck.

> Why not a local Ollama? Ollama runs on your own laptop, so judges cannot reach it when the laptop is off.
> Gemini and Groq are free and run online.

---

## 0. One-time setup

1. A **GitHub** account: https://github.com/signup
2. A **Vercel** account: https://vercel.com/signup → *Continue with GitHub*, **Hobby** plan.
3. An **Upstash** account: https://console.upstash.com (sign in with GitHub or Google).
4. A **Gemini** API key: https://aistudio.google.com/apikey → *Create API key*. Keep it.
5. *(Optional)* A **Groq** API key: https://console.groq.com/keys → *Create API Key*. Keep it.
6. Node.js 22.18 or newer on your laptop, for `npm run keys` and the checks in step 5.

## 1. Code on GitHub

The code is in [risma77901-commits/LearnSphere](https://github.com/risma77901-commits/LearnSphere), branch `main`. Fork it, or use your own copy.

## 2. Create the Upstash Redis database

1. At https://console.upstash.com → **Create Database** (Redis).
2. Any name (e.g. `learnsphere`), nearest region (e.g. Singapore), **Free** plan.
3. Open the database → **REST API** section → copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN**.

All three apps share this one database (data is separated by the prefixes `learnsphere:`, `openlab:`, `verifylab:`).

## 3. Create a signing key for each agent

On your laptop, from the project folder:
```bash
npm install
npm run keys -- --print
```
It prints three `AGENT_PRIVATE_KEY=...` lines (for learnsphere, openlab, verifylab). Keep all three.
**Do not share or commit them.** These keys are required on Vercel; without them the app fails with a clear error message.

## 4. Deploy the 3 projects on Vercel

Repeat this **three times**, once per app. Recommended order: **openlab → verifylab → learnsphere**
(LearnSphere needs the URLs of the other two).

1. https://vercel.com/new → **Import** the repository.
2. **Project Name**: for example `learnsphere-openlab`, `learnsphere-verifylab` and `learnsphere-app`. Vercel makes the domain from the name, and adds words when the name is taken: ours ended up as `learn-sphere-ruddy-ten.vercel.app`. Look the domain up under **Settings → Domains** and use that one below.
3. **Root Directory** → **Edit** → choose `apps/openlab` (then `apps/verifylab`, `apps/learnsphere`).
4. The framework is detected as **Next.js**. Leave the build & install commands at their defaults.
5. Open **Environment Variables** and fill them in from the tables below.
6. Click **Deploy**.

### Environment variables per project

**openlab** (`apps/openlab`)

| Name | Value |
|---|---|
| `AGENT_PRIVATE_KEY` | the "openlab" key from step 3 |
| `UPSTASH_REDIS_REST_URL` | from step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | from step 2 |
| `LEARNSPHERE_URL` | `https://learn-sphere-ruddy-ten.vercel.app`, or your own LearnSphere domain (used at build time: the free model router in `agent-manifest.json`) |

**verifylab** (`apps/verifylab`)

| Name | Value |
|---|---|
| `AGENT_PRIVATE_KEY` | the "verifylab" key from step 3 |
| `UPSTASH_REDIS_REST_URL` | from step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | from step 2 |
| `GEMINI_API_KEY` | from Google AI Studio |
| `GROQ_API_KEY` | *(optional)* from Groq |
| `VERIFYLAB_GRADER` | `auto` (order: Gemini → Groq → Claude → keywords; a provider without a key is skipped) |
| `LEARNSPHERE_URL` | `https://learn-sphere-ruddy-ten.vercel.app`, or your own LearnSphere domain (used at build time: the free model router in `agent-manifest.json`) |

**learnsphere** (`apps/learnsphere`)

| Name | Value |
|---|---|
| `AGENT_PRIVATE_KEY` | the "learnsphere" key from step 3 |
| `UPSTASH_REDIS_REST_URL` | from step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | from step 2 |
| `OPENLAB_URL` | `https://learnsphere-openlab.vercel.app` (openlab's production domain, no trailing `/`) |
| `VERIFYLAB_URL` | `https://learnsphere-verifylab.vercel.app` |
| `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `GEMINI_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY` | keys for the free model router `/api/llm/v1` that visitors use without their own key. Set **at least one**; every provider without a key is skipped. One official free account per provider. |
| `LLM_ROUTER_ORDER` | *(optional)* e.g. `groq,cerebras,gemini,mistral,openrouter` (the default). On a 429, quota or provider error the router rests that provider (Retry-After, else 60 s, 15 min for a spent daily quota) and tries the next. |
| `GROQ_ROUTER_MODEL`, `CEREBRAS_ROUTER_MODEL`, `GEMINI_ROUTER_MODEL`, `MISTRAL_ROUTER_MODEL`, `OPENROUTER_ROUTER_MODEL` | *(optional)* model per provider. Defaults are small, fast, tool-calling models: `openai/gpt-oss-20b`, `gpt-oss-120b`, `gemini-3.8-flash`, `mistral-small-latest`, `openrouter/free`. |
| `LLM_PROXY_BASE_URL`, `LLM_PROXY_API_KEY`, `LLM_PROXY_MODEL` | *(optional)* any other OpenAI-compatible provider; tried first |
| `LLM_PROXY_MAX_TOKENS`, `LLM_CACHE_TTL_SECONDS`, `LLM_PROXY_PER_IP_PER_HOUR` | *(optional)* token cap per answer (default 1024), cache of identical requests (default 600 s, `0` turns it off), calls per hour per IP (default 120). Also set spending caps on the provider keys where offered. |

Where to get the free keys: Groq https://console.groq.com/keys, Cerebras https://cloud.cerebras.ai, Google AI Studio https://aistudio.google.com/apikey,
Mistral https://console.mistral.ai (free "Experiment" plan, needs phone verification and allows training on your data), OpenRouter https://openrouter.ai/keys (`:free` models).
The response header `X-LearnSphere-Router` shows which provider answered, and `X-LearnSphere-Cache: hit` a cached answer.

The `*_URL` values are baked into each site's public agent files at build time: after changing one, **Redeploy**.

The headers and footers link to our own three domains by default. With other domains, also set `VERIFYLAB_URL` in openlab and `OPENLAB_URL` in verifylab.

`PUBLIC_URL` is not needed: each app uses its Vercel production domain automatically. Set it only if you use a custom domain.

> Changed an environment variable after deploying? Open the project → **Deployments** → the three dots on the latest deployment → **Redeploy**.

## 5. Check the deployment

Open in a browser (replace with your domains):

- `https://learnsphere-openlab.vercel.app/api/health` → `"storage": "upstash"`
- `https://learnsphere-verifylab.vercel.app/api/health` → `"storage": "upstash"`, `"graders": ["gemini:...", ...]`
- `https://learn-sphere-ruddy-ten.vercel.app/api/health` → `openlab.agentCard` and `verifylab.agentCard` are `"ok"`

Open Agentic Web files (each must return JSON with `Access-Control-Allow-Origin: *`):

- `https://learn-sphere-ruddy-ten.vercel.app/agent-manifest.json` and `/learnsphere_tutor.network.json`
- `https://learnsphere-openlab.vercel.app/agent-manifest.json` and `/openlab_guide.network.json`
- `https://learnsphere-verifylab.vercel.app/agent-manifest.json` and `/verifylab_assessor.network.json`

Check them the way another agent site sees them (from the repo root):

```bash
node vendor/agentify-website/scripts/check_partner.mjs https://learnsphere-openlab.vercel.app/openlab_guide --origin https://learn-sphere-ruddy-ten.vercel.app
node vendor/agentify-website/scripts/check_partner.mjs https://learnsphere-verifylab.vercel.app/verifylab_assessor --origin https://learn-sphere-ruddy-ten.vercel.app
node vendor/agentify-website/scripts/check_partner.mjs https://learn-sphere-ruddy-ten.vercel.app/learnsphere_tutor
```

`npm run check-peer` checks the messages between the servers: the shapes, the signatures, and whether the examiner refuses an answer key.

```bash
npm run check-peer -- https://learnsphere-openlab.vercel.app
npm run check-peer -- https://learnsphere-verifylab.vercel.app
```

Then try the flow at `https://learn-sphere-ruddy-ten.vercel.app`: pick the competency → practice → essays → Passport.
Also try it through **🤖 Ask LearnSphere** (bottom right): "Start the lesson", then give your answers in the chat, then "Ask VerifyLab whether my Passport is genuine" (a consent card appears before VerifyLab is contacted).
The Passport should carry a green *Genuine* stamp and name the AI model that marked it. If it says that no AI model was available, VerifyLab has no working key.

## 6. What to give the judges

- Main link: `https://learn-sphere-ruddy-ten.vercel.app`
- Agent network URLs: `https://learn-sphere-ruddy-ten.vercel.app/learnsphere_tutor`, `https://learnsphere-openlab.vercel.app/openlab_guide`, `https://learnsphere-verifylab.vercel.app/verifylab_assessor`
- Agent cards (LearnSphere's own signing protocol): `https://<each-domain>/.well-known/agent.json`
- The Passport link of a finished demo session (kept for 120 days).

## Updating a running deployment

All three projects deploy again whenever `main` changes, and they don't finish at the same moment. Sites that speak different versions of the
protocol refuse each other's messages, so after a change of `PROTOCOL_VERSION` starting a lesson can fail for a minute or two. It's over when
`/api/health` on LearnSphere says `"ok"` for both partners.

Keep VerifyLab's `AGENT_PRIVATE_KEY`. With a new one, Passports signed with the old key no longer check out as genuine.

## Common problems

| Symptom | Cause & fix |
|---|---|
| Error `AGENT_PRIVATE_KEY is required` | The env var is missing in that project → add it, then Redeploy. |
| `/api/health` shows `"storage": "memory"` | Upstash env vars missing or mixed up → check names & values, Redeploy. |
| “Assessment result failed provenance verification” | VerifyLab's `AGENT_PRIVATE_KEY` changed after the assessment was created, or `VERIFYLAB_URL` is wrong. |
| Every result says a keyword check marked it | `GEMINI_API_KEY` is wrong or the daily quota is used up → add `GROQ_API_KEY` as a backup. |
| LearnSphere: `Agent card ... HTTP 401/404` | `OPENLAB_URL`/`VERIFYLAB_URL` is wrong, or points at a protected *preview* URL. Use the `*.vercel.app` production domain. |
| Assistant says the free model is not set up | No router key (`GROQ_API_KEY`, `CEREBRAS_API_KEY`, …) in the **learnsphere** project, or all of them out of quota → add it and Redeploy, or add your own key in ⚙ AI model settings. |
| Consent card allowed, then "not allowed" / partner refused | A `*_URL` was wrong at build time → fix it and Redeploy every project (the URLs are baked into the agent files). |
| Build fails with "Cannot find module @learnsphere/protocol" | Make sure Root Directory is `apps/<name>` and *Include files outside of the Root Directory* is enabled (it is by default). |

## Privacy note

The Gemini and Groq free tiers may use request data to improve their services. That is fine for this hackathon demo
(no login and no real student data), but do not enter real personal data.
