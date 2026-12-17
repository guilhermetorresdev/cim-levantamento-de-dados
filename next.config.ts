import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { generatePortalHeaders } from "../../security-headers.mjs";

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: generatePortalHeaders() }];
  },
  // O Design System publica FONTE (.ts/.tsx), não bundle: sem transpilePackages,
  // o Turbopack recusa `@prefeitura-betim/portais-ui/src/index.ts` com
  // "Unknown module type".
  transpilePackages: ["@prefeitura-betim/portais-ui"],
  output: "standalone",
};

export default nextConfig;
