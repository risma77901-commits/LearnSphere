# Browser tests

Two walks through the three sites in Chromium, with Playwright. No LLM key needed: a scripted model
stands in for the assistant's, and VerifyLab marks with its keyword check.

| Test | What it does |
|---|---|
| `site-tour.cjs` | Buttons only. Forges the sample Passport, fails the tour's exam, gets a second lesson, passes, checks the Passport with `verify-passport` and at VerifyLab, tries to slip VerifyLab an answer key, and opens every page on a phone. |
| `agentic-flow.cjs` | Through the assistant. Starts a lesson, submits practice and essays (each with its confirmation dialog), asks VerifyLab's network to confirm the result (consent card, read on VerifyLab's origin) and OpenLab's network for material. |

```bash
npm run build
node tests/e2e/mock-llm.mjs &                       # scripted model on 127.0.0.1:4000
export LLM_PROXY_BASE_URL=http://127.0.0.1:4000/v1 LLM_PROXY_API_KEY=test LLM_PROXY_MODEL=mock
npm run start -w apps/learnsphere & npm run start -w apps/openlab & VERIFYLAB_GRADER=stub npm run start -w apps/verifylab &
node tests/e2e/site-tour.cjs                        # both need Playwright + Chromium
node tests/e2e/agentic-flow.cjs
```

The mock logs every model call to `$MOCK_LLM_LOG`: all of them arrive through LearnSphere's
free router with the server key, including the calls made by OpenLab's and VerifyLab's
networks, which run in the visitor's browser on the caller's router (spec §3.2, §4).

LearnSphere remembers identical model requests for ten minutes. After a change to the mock, restart LearnSphere too.
