import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["exceljs"],
  // Read at runtime, so ship them with the server: the JSON files in /data (preview store, default settings) and the fonts for sharing-preview images.
  // Contact us takes a photo: allow up to 6 MB per form (photos are shrunk in the browser first).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // Old addresses of the Contact us form and page.
  async redirects() {
    return [
      { source: "/enquiry", destination: "/contact", permanent: true },
      { source: "/info/contact", destination: "/contact", permanent: true },
    ];
  },
  outputFileTracingIncludes: { "/**": ["./data/**/*.json", "./lib/og-fonts/*.woff"] },
};

export default nextConfig;
