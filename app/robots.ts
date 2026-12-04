import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Tells search engines what to read. Private pages (cart, checkout, account, admin) stay out.
 * Netlify preview builds (CONTEXT other than "production") ask not to be listed at all.
 */
export default function robots(): MetadataRoute.Robots {
  const preview = process.env.CONTEXT && process.env.CONTEXT !== "production";
  if (preview) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/cart", "/checkout", "/login", "/auth/", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
