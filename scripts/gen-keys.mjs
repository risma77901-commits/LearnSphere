// Membuat pasangan kunci Ed25519 per agent.
//   npm run keys             → menulis apps/<agent>/.env.local (untuk lokal)
//   npm run keys -- --print  → mencetak nilai AGENT_PRIVATE_KEY untuk ditempel di Vercel
// Lokal: opsional (tanpa kunci, tiap agent membuat kunci sementara).
// Deploy: WAJIB, agar semua instance serverless memakai kunci yang sama.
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
    console.log(`${file}: kunci sudah ada, dilewati`);
    continue;
  }
  let env = `${existing.replace(/^AGENT_PRIVATE_KEY=\s*$/m, "")}AGENT_PRIVATE_KEY=${newKey()}\n`;
  if (!existing.includes("PUBLIC_URL=")) env += `PUBLIC_URL=http://localhost:${port}\n`;
  writeFileSync(file, env);
  console.log(`${file}: kunci dibuat`);
}
