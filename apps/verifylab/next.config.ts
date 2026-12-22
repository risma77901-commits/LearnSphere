import type { NextConfig } from "next";

/** Public agent files that other agent sites fetch from the browser (spec §3.3: CORS enabled). */
const PUBLIC_AGENT_FILES = [
  "/agent-manifest.json",
  "/verifylab_assessor.network.json",
  "/links.json",
  "/agent-mcp.json",
  "/.well-known/nsdeploy.json",
  "/.well-known/nsdeploy-agent.json",
];

const nextConfig: NextConfig = {
  transpilePackages: ["@learnsphere/protocol", "@learnsphere/ui"],
  devIndicators: false,
  async headers() {
    return [
      ...PUBLIC_AGENT_FILES.map((source) => ({
        source,
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=60" },
        ],
      })),
      {
        // Coded tools run in this worker with no network and no other scripts.
        source: "/runtime/sandbox-worker.js",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'" }],
      },
    ];
  },
};

export default nextConfig;
