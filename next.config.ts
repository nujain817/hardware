import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["exceljs"],
  // Read at runtime, so ship them with the server: the JSON files in /data (preview store, default settings) and the fonts for sharing-preview images.
  outputFileTracingIncludes: { "/**": ["./data/**/*.json", "./lib/og-fonts/*.woff"] },
};

export default nextConfig;
