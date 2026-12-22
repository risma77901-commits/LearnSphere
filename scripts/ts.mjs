// Lets Node run this repository's TypeScript as it is (Node 22.18 or newer):
//   node --import ./scripts/ts.mjs scripts/check-peer.ts
// Node drops the types by itself. What is missing is the file extension on relative imports,
// and the "server-only" marker, which only Next.js knows.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (/^\.\.?\//.test(specifier) && context.parentURL) {
      const file = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(file))) return next(file.href, context);
    }
    return next(specifier, context);
  },
});
