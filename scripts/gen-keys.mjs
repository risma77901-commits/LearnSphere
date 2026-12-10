// Generates one Ed25519 key pair per agent.
//   npm run keys             → writes apps/<agent>/.env.local (local dev)
//   npm run keys -- --print  → prints AGENT_PRIVATE_KEY values to paste into Vercel
// Local: optional (without a key, each agent creates a temporary one).
// Deploy: REQUIRED, so every serverless instance uses the same key.
import { generateKeyPairSync } from "node:crypto";
import { writeFileSync, existsSync, readFileSync } from "node:fs";

const agents = { learnsphere: 3000, openlab: 3001, verifylab: 3002 };
const print = process.argv.includes("--print");
const newKey = () =>
  generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");

for (const [name, port] of Object.entries(agents)) {
  if (print) {
    console.log(`\n# Vercel project: ${name}\nAGENT_PRIVATE_KEY=${newKey()}`);
    continue;
  }
  const file = `apps/${name}/.env.local`;
  const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (/AGENT_PRIVATE_KEY=\S/.test(existing)) {
    console.log(`${file}: key already present, skipped`);
    continue;
  }
  let env = `${existing.replace(/^AGENT_PRIVATE_KEY=\s*$/m, "")}AGENT_PRIVATE_KEY=${newKey()}\n`;
  if (!existing.includes("PUBLIC_URL=")) env += `PUBLIC_URL=http://localhost:${port}\n`;
  writeFileSync(file, env);
  console.log(`${file}: key created`);
}
