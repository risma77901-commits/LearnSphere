# End-to-end check of the agentic flow

Runs the three sites with a scripted model (no LLM key needed) and drives the assistant in
Chromium with Playwright: start a lesson, submit practice (confirmation dialog), submit
essays (dialog, signed grading on VerifyLab's server), ask VerifyLab through its peer
network to confirm the Passport (consent card, bridge read on VerifyLab's origin), and ask
OpenLab's peer network for material.

```bash
npm run build
node tests/e2e/mock-llm.mjs &                       # scripted model on 127.0.0.1:4000
export LLM_PROXY_BASE_URL=http://127.0.0.1:4000/v1 LLM_PROXY_API_KEY=test LLM_PROXY_MODEL=mock
npm run start -w apps/learnsphere & npm run start -w apps/openlab & VERIFYLAB_GRADER=stub npm run start -w apps/verifylab &
node tests/e2e/agentic-flow.cjs                     # needs Playwright + Chromium
```

The mock logs every model call to `$MOCK_LLM_LOG`: all of them arrive through LearnSphere's
free router with the server key, including the calls made by OpenLab's and VerifyLab's
networks, which run in the visitor's browser on the caller's router (spec §3.2, §4).
