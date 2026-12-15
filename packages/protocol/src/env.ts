/**
 * Clean up environment variables pasted with stray quotes or spaces, such as
 * UPSTASH_REDIS_REST_URL="https://x.upstash.io" copied from a .env file into the
 * Vercel dashboard (Vercel keeps the quotes as part of the value).
 * Runs once, as a side effect of importing this module.
 */
export function unquoteEnvValue(value: string): string {
  let v = value.trim();
  while (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

for (const [name, value] of Object.entries(process.env)) {
  if (typeof value !== "string") continue;
  const clean = unquoteEnvValue(value);
  if (clean !== value) process.env[name] = clean;
}
