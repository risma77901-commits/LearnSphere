# Free Deployment Guide — LearnSphere (3 sites)

Result: three public HTTPS sites that judges can open at any time, at no cost.

| Service | Used for | Cost |
|---|---|---|
| **GitHub** | Hosts the code; Vercel deploys from it | Free |
| **Vercel (Hobby)** | Hosts the 3 Next.js apps, each on its own `*.vercel.app` domain | Free |
| **Upstash Redis** | Stores sessions, Passports, activities, assessments (one shared database) | Free (500K commands/month, 250 MB) |
| **Google AI Studio (Gemini)** | Main essay grader in VerifyLab | Free tier (per-minute/per-day limits) |
| **Groq** *(optional, recommended)* | Backup grader if the Gemini quota runs out | Free tier |

If every LLM grader fails, VerifyLab falls back to the keyword stub, so the demo never gets stuck.

> Why not a local Ollama? Ollama runs on your own laptop, so judges cannot reach it when the laptop is off.
> Gemini and Groq are free and run online.

---

## 0. One-time setup

1. A **GitHub** account: https://github.com/signup
2. A **Vercel** account: https://vercel.com/signup → *Continue with GitHub*, **Hobby** plan.
3. An **Upstash** account: https://console.upstash.com (sign in with GitHub or Google).
4. A **Gemini** API key: https://aistudio.google.com/apikey → *Create API key*. Keep it.
5. *(Optional)* A **Groq** API key: https://console.groq.com/keys → *Create API Key*. Keep it.
6. Node.js 20+ on your laptop (to run `npm run keys`).

## 1. Code on GitHub

The code is already in `risma77901-commits/learnsphere` (branch `main`).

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

1. https://vercel.com/new → **Import** the `learnsphere` repository.
2. **Project Name**: `learnsphere-openlab` (then `learnsphere-verifylab`, `learnsphere-app`). The name becomes the domain `https://<name>.vercel.app`.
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

**verifylab** (`apps/verifylab`)

| Name | Value |
|---|---|
| `AGENT_PRIVATE_KEY` | the "verifylab" key from step 3 |
| `UPSTASH_REDIS_REST_URL` | from step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | from step 2 |
| `GEMINI_API_KEY` | from Google AI Studio |
| `GROQ_API_KEY` | *(optional)* from Groq |
| `VERIFYLAB_GRADER` | `auto` (order: Gemini → Groq → stub) |

**learnsphere** (`apps/learnsphere`)

| Name | Value |
|---|---|
| `AGENT_PRIVATE_KEY` | the "learnsphere" key from step 3 |
| `UPSTASH_REDIS_REST_URL` | from step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | from step 2 |
| `OPENLAB_URL` | `https://learnsphere-openlab.vercel.app` (openlab's production domain, no trailing `/`) |
| `VERIFYLAB_URL` | `https://learnsphere-verifylab.vercel.app` |

`PUBLIC_URL` is not needed: each app uses its Vercel production domain automatically. Set it only if you use a custom domain.

> Changed an environment variable after deploying? Open the project → **Deployments** → the three dots on the latest deployment → **Redeploy**.

## 5. Check the deployment

Open in a browser (replace with your domains):

- `https://learnsphere-openlab.vercel.app/api/health` → `"storage": "upstash"`
- `https://learnsphere-verifylab.vercel.app/api/health` → `"storage": "upstash"`, `"graders": ["gemini:...", ...]`
- `https://learnsphere-app.vercel.app/api/health` → `openlab.agentCard` and `verifylab.agentCard` are `"ok"`

Then try the flow at `https://learnsphere-app.vercel.app`: pick the competency → practice → essays → Passport.
On the Passport, **graded by** should show `gemini:...` (not `stub-keyword`) and provenance should say **Verified**.

## 6. What to give the judges

- Main link: `https://learnsphere-app.vercel.app`
- Agent cards: `https://<each-domain>/.well-known/agent.json`
- The Passport link of a finished demo session (kept in Upstash for 14 days).

## Common problems

| Symptom | Cause & fix |
|---|---|
| Error `AGENT_PRIVATE_KEY is required` | The env var is missing in that project → add it, then Redeploy. |
| `/api/health` shows `"storage": "memory"` | Upstash env vars missing or mixed up → check names & values, Redeploy. |
| Provenance **verification failed** | VerifyLab's `AGENT_PRIVATE_KEY` changed after the assessment was created, or `VERIFYLAB_URL` is wrong. |
| Grader is always `stub-keyword` | `GEMINI_API_KEY` is wrong or the daily quota is used up → add `GROQ_API_KEY` as a backup. |
| LearnSphere: `Agent card ... HTTP 401/404` | `OPENLAB_URL`/`VERIFYLAB_URL` is wrong, or points at a protected *preview* URL. Use the `*.vercel.app` production domain. |
| Build fails with "Cannot find module @learnsphere/protocol" | Make sure Root Directory is `apps/<name>` and *Include files outside of the Root Directory* is enabled (it is by default). |

## Privacy note

The Gemini and Groq free tiers may use request data to improve their services. That is fine for this hackathon demo
(no login and no real student data), but do not enter real personal data.
