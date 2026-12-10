import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@learnsphere/protocol"],
  devIndicators: false,
};

export default nextConfig;
