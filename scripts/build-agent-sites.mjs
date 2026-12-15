// Builds the public Open Agentic Web files of each LearnSphere site.
//
// Usage:
//   node scripts/build-agent-sites.mjs [learnsphere|openlab|verifylab ...] [--check]
//
// For each app it:
//   1. copies the vendored browser runtime (vendor/agentify-website/runtime) to public/runtime,
//   2. copies apps/<app>/agent/* to public/, filling in {{LEARNSPHERE_URL}}, {{OPENLAB_URL}},
//      {{VERIFYLAB_URL}} and their *_ORIGIN forms from the environment,
//   3. runs the reference build_network.mjs, which writes <network>.network.json,
//      agent-mcp.json, .well-known/nsdeploy*.json and bridge/, and checks the network.
//
// The URLs come from the same variables the apps use: PUBLIC_URL (or Vercel's production
// domain) for the site itself, and LEARNSPHERE_URL, OPENLAB_URL, VERIFYLAB_URL for the others.
// Local defaults put LearnSphere on localhost and its partners on 127.0.0.1, so the
// runtime's local key cookie never reaches a partner site.

import { execFileSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = path.join(ROOT, "vendor", "agentify-website");

const SITES = {
  learnsphere: { port: 3000, host: "localhost", network: "learnsphere_tutor" },
  openlab: { port: 3001, host: "127.0.0.1", network: "openlab_guide" },
  verifylab: { port: 3002, host: "127.0.0.1", network: "verifylab_assessor" },
};

const TEXT = new Set([".hocon", ".json", ".js", ".mjs", ".css", ".html", ".md"]);

function trimUrl(u) {
  // Values pasted into Vercel with quotes keep them ("https://x" -> https://x).
  return u.trim().replace(/^["']+|["']+$/g, "").trim().replace(/\/+$/, "");
}

/** The public URL of a site, as the build environment sees it. */
function siteUrl(app, self) {
  const envName = `${app.toUpperCase()}_URL`;
  if (app === self) {
    if (process.env.PUBLIC_URL) return trimUrl(process.env.PUBLIC_URL);
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${trimUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`;
  }
  if (process.env[envName]) return trimUrl(process.env[envName]);
  const { host, port } = SITES[app];
  return `http://${host}:${port}`;
}

function replacements(self) {
  const out = {};
  for (const app of Object.keys(SITES)) {
    const url = siteUrl(app, self);
    out[`{{${app.toUpperCase()}_URL}}`] = url;
    out[`{{${app.toUpperCase()}_ORIGIN}}`] = new URL(url).origin;
  }
  return out;
}

async function copyTemplated(src, dest, vars) {
  const info = await stat(src);
  if (info.isDirectory()) {
    await mkdir(dest, { recursive: true });
    for (const name of await readdir(src)) await copyTemplated(path.join(src, name), path.join(dest, name), vars);
    return;
  }
  if (!TEXT.has(path.extname(src))) {
    await cp(src, dest);
    return;
  }
  let text = await readFile(src, "utf8");
  for (const [k, v] of Object.entries(vars)) text = text.split(k).join(v);
  const left = text.match(/\{\{[A-Z_]+\}\}/);
  if (left) throw new Error(`${src}: unknown placeholder ${left[0]}`);
  await writeFile(dest, text);
}

async function buildSite(app, check) {
  const { network } = SITES[app];
  const appDir = path.join(ROOT, "apps", app);
  const agentDir = path.join(appDir, "agent");
  const pub = path.join(appDir, "public");
  const vars = replacements(app);

  // public/ is generated: start clean so no stale network or bridge file is served.
  await rm(pub, { recursive: true, force: true });
  await mkdir(pub, { recursive: true });
  await cp(path.join(VENDOR, "runtime"), path.join(pub, "runtime"), { recursive: true });
  await copyTemplated(agentDir, pub, vars);

  const builder = path.join(VENDOR, "scripts", "build_network.mjs");
  const args = ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", builder, path.join(pub, `${network}.hocon`), "--manifest", path.join(pub, "agent-manifest.json")];
  execFileSync(process.execPath, args, { stdio: "inherit" });
  if (check) execFileSync(process.execPath, [...args, "--check"], { stdio: "inherit" });
  console.log(`✓ ${app}: ${vars[`{{${app.toUpperCase()}_URL}}`]}/${network}`);
}

const argv = process.argv.slice(2);
const check = argv.includes("--check");
const apps = argv.filter((a) => !a.startsWith("--"));
for (const app of apps.length ? apps : Object.keys(SITES)) {
  if (!SITES[app]) throw new Error(`Unknown app: ${app}`);
  await buildSite(app, check);
}
