# Bath & kitchen store

Online store for premium bath and kitchen fittings.

## Search engines (SEO)

- Page titles, descriptions, canonical links and sharing previews: `lib/seo.ts` (`pageMeta`).
- Google structured data: products (price in INR, stock, brand), breadcrumbs, the store and the website search box.
- `/sitemap.xml` (all pages, built live), `/robots.txt` (keeps cart, checkout, account and admin out).
- Sharing pictures: `/og/store` and `/og/p/<product>` (generated until real photos exist).
- Google Merchant Center feed: `/feeds/google-products.xml` (only products with real photos; `?all=1` for all).
- Showroom address, map pin, hours and the Search Console code go in `lib/store-config.ts`. Fields left in [brackets] are skipped.
- When the real domain is live, set `NEXT_PUBLIC_SITE_URL` in Netlify (e.g. `https://www.example.in`) and redeploy.
