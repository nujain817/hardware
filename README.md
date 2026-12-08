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

- The store runs in quote mode by default (`lib/store-config.ts`, `ORDERING`): no payment, no checkout. Anyone can browse and send their quote list without signing in: name, mobile and city (email and notes optional). Bot trap field plus at most 5 requests per visitor in 10 minutes. Signing in is optional: details fill in from the account, and signed-in customers see their requests under Your account.
- After sending, the customer gets a "Send on WhatsApp" button with the whole request written out for the store's number (free click-to-chat, works without any API).
- Contact us (`/contact`, old `/enquiry` and `/info/contact` redirect there): for products not on the site. Name, mobile, email, what they need, details, a link and an optional photo. No sign-in needed. Photos go to a private Supabase Storage bucket `lead-photos`, created automatically on first use; the admin sees them on the lead.
- Each request is saved as a lead (Admin → Leads, "Quote requests") with the products, quantities and the total at website prices. `OWNER_EMAIL` gets the list by email (reply goes to the customer), and the customer gets a copy when they gave an email.
- Out-of-stock pieces can be added too ("Available to order"); Notify me still works.
- To switch cash-on-delivery ordering back on later, set `NEXT_PUBLIC_ORDERING=cod` in Netlify.

## Alerts for every new lead

- **Email:** each quote request, enquiry and Notify me request is emailed to `OWNER_EMAIL` through Resend (`RESEND_API_KEY`, `ORDER_EMAIL_FROM`). Before a domain is verified in Resend, `ORDER_EMAIL_FROM="Finish & Flow <onboarding@resend.dev>"` can send only to the Resend account's own email, which is enough for owner alerts; customer copies need the verified domain.
- **WhatsApp:** `lib/adapters/whatsapp.ts` sends an approved Utility template through Meta's WhatsApp Cloud API to `WHATSAPP_ALERT_TO` (defaults to the store's WhatsApp number). Needs `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`; template name `new_website_lead` (or `WHATSAPP_TEMPLATE`) with five body variables: kind of lead, name, mobile, what they asked for, admin link. Nothing is sent until these are set. The sending number must be a number registered to the Cloud API (Meta's test number works for up to 5 recipients), not the owner's own WhatsApp number.

## Sign-in security

- Accounts live in Supabase Auth (the `auth.users` table in the project's database). Passwords are never stored: Supabase keeps only a bcrypt hash, which can't be turned back into the password. Name and mobile are saved on the account.
- New and changed passwords: at least 8 characters with a letter and a number, not a common password and not the email name (`lib/passwords.ts`).
- Guessing is slowed down: 5 wrong passwords lock that account for 15 minutes, and one visitor can try at most 20 sign-ins in 15 minutes (`lib/rate-limit.ts`, kept per server). Supabase adds its own limits.
- Sign-in cookies are httpOnly, secure on the live site and sameSite=lax. Pages send X-Frame-Options, HSTS and nosniff headers; login, account and admin pages are never cached.
- Database tables have row security on with no public access; only the server (secret key) reads them.

## Project lists and trade accounts

- One-time setup: run `supabase/accounts.sql` in Supabase → SQL Editor (adds the `accounts` table). Until then, saving lists and trade applications show a friendly "not switched on yet" message and Admin → Trade accounts shows the same instruction.
- Project lists (signed-in customers): "Save to a project list" on product pages, "Save list" on the quote list page. Your account lists them with "Send for a quote", which loads the list into the quote list.
- Trade accounts: `/trade` application (firm, profession, city, mobile, optional GSTIN and website). It arrives as a lead (TR number, WhatsApp/email alert) and in Admin → Trade accounts, where the owner approves with a % off MRP. Signed-in approved accounts see that price everywhere (the shop's own offer wins if lower); their quote requests are marked "Trade account" in Leads.
