import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["exceljs"],
  // Read at runtime, so ship them with the server: the JSON files in /data (preview store, default settings) and the fonts for sharing-preview images.
  // Contact us takes a photo: allow up to 6 MB per form (photos are shrunk in the browser first).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // Old addresses of the Contact us form and page.
  // Basic browser protections on every page.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" }, // the site can't be shown inside another site (stops click-jacking on the login form)
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/(login|account|reset-password|admin)(.*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/enquiry", destination: "/contact", permanent: true },
      { source: "/info/contact", destination: "/contact", permanent: true },
    ];
  },
  outputFileTracingIncludes: { "/**": ["./data/**/*.json", "./lib/og-fonts/*.woff"] },
};

export default nextConfig;
