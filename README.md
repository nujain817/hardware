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

## Orders after checkout

- Admin → Orders → open an order: change status, add courier and tracking number (and link), record a refund, WhatsApp the customer. Every change is kept in the order's history.
- The customer is emailed at packed, dispatched (with tracking), delivered and cancelled. Emails need `RESEND_API_KEY` and `ORDER_EMAIL_FROM`; `OWNER_EMAIL` gets a copy when a customer cancels.
- Customers can cancel from their account until the order is dispatched. Paid online orders then show "Refund due" in the admin.

## Search

- `lib/services/search.ts`: Indian words (commode, tap, jet spray, geyser…), the sheet's short forms (WM, HS, 1H, Lav), plurals and small spelling mistakes. Add more word pairs to `PHRASES` and `WORDS` there.
- Suggestions while typing come from `/api/search/suggest`.

## Out of stock

- Product pages offer Ask on WhatsApp, Send an enquiry and Notify me. Notify me requests appear under Admin → Enquiries and are emailed automatically when a daily Excel upload brings the product back.

## Launch checks

- Visitor statistics: set `NEXT_PUBLIC_GA_ID` (Google Analytics 4, `G-…`) and/or `NEXT_PUBLIC_CLARITY_ID` (Microsoft Clarity) in Netlify. Nothing loads without them. Orders send a GA4 `purchase` event.
- Spam: hidden bot-trap fields and per-visitor limits on enquiries, Notify me, sign-up and forgot password.
- Backups: `npm run db:backup` saves orders, enquiries, settings and products to `backups/` (not committed). The "Daily backup" GitHub Action does the same every night at 2 AM India time once the repository secrets `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` are added; download it from Actions → Daily backup → Artifacts (kept 30 days).

## Quote requests instead of online orders

- The store runs in quote mode by default (`lib/store-config.ts`, `ORDERING`): no payment, no checkout, no customer sign-in. The bag is the "quote list"; customers send it with their name, mobile, optional email, city, PIN and how they'd like a reply.
- Each request is saved as a lead (Admin → Leads, "Quote requests") with the products, quantities and the total at website prices. `OWNER_EMAIL` gets the list by email (reply goes to the customer), and the customer gets a copy when they gave an email.
- Out-of-stock pieces can be added too ("Available to order"); Notify me still works.
- To switch cash-on-delivery ordering back on later, set `NEXT_PUBLIC_ORDERING=cod` in Netlify.
