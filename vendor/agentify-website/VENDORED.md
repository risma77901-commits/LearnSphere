# Vendored: agentify-website

Copied unchanged from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web)
`skills/agentify-website/` at commit `8ed7a3d` (Apache-2.0, see `LICENSE` and `runtime/LICENSE.txt`).

- `runtime/` is the browser runtime each LearnSphere site serves at `/runtime/` (copied into `public/` at build time by `scripts/build-agent-sites.mjs`).
- `scripts/build_network.mjs` turns each site's HOCON into the published `<network>.network.json` and checks it.
- `scripts/check_partner.mjs` checks a live site the way another agent site sees it.

Do not edit these files; update them by copying a newer version.
