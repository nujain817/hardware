import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/manrope/300.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "./globals.css";
import { CartProvider } from "@/components/cart-context";
import { CartLink } from "@/components/cart-link";
import { loadShop } from "@/lib/shop";
import { getUser } from "@/lib/auth";
import { isLive } from "@/lib/data";
import { STORE } from "@/lib/store-config";
import { slugify } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: { default: `${STORE.name} · ${STORE.tagline}`, template: `%s · ${STORE.name}` },
  description: "Showers, basins, sanitaryware and kitchen fittings from Kohler, Brizo, Delta, Duravit and more. MRP incl. GST, cash on delivery available.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ menus }, user] = await Promise.all([loadShop(), getUser()]);
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <CartProvider>
          {!isLive && (
            <div className="bg-bronze text-cream text-center text-xs py-1.5 px-4">
              Preview: sample stock, test payments and demo sign-in. Nothing here is a real order.
            </div>
          )}
          <div className="border-b border-line text-center text-[11px] tracking-[0.2em] uppercase text-muted py-2.5 px-4">
            Store pickup · Cash on delivery · GST invoice on every order
          </div>
          <header className="mx-auto w-full max-w-[1360px] px-4 sm:px-8 py-5 sm:py-6 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3 md:gap-4">
            <form action="/search" className="hidden md:flex items-center gap-2 border-b border-line max-w-[260px]">
              <label htmlFor="q" className="sr-only">Search</label>
              <input id="q" name="q" placeholder="Search products or codes" className="bg-transparent py-2 text-sm outline-none w-full" />
            </form>
                        <Link href="/" className="font-display text-xl sm:text-[32px] tracking-[0.12em] sm:tracking-[0.25em] uppercase md:text-center whitespace-nowrap">
              {STORE.name}
            </Link>
            <nav aria-label="Account" className="flex justify-end gap-3 sm:gap-5 eyebrow !text-[10px] sm:!text-[11px] !tracking-[0.12em] sm:!tracking-[0.2em] whitespace-nowrap">
              <Link href="/search" className="md:hidden">Search</Link>
              <Link href={user ? "/account" : "/login"}>{user ? "Account" : "Sign in"}</Link>
              <CartLink />
            </nav>
          </header>
          <nav aria-label="Categories" className="border-y border-line">
            <ul className="mx-auto max-w-[1360px] px-4 sm:px-8 py-3.5 flex gap-x-7 gap-y-2 overflow-x-auto eyebrow !text-[11px] whitespace-nowrap">
              {menus.map((m) => (
                <li key={m.name}>
                  <Link href={`/c/${slugify(m.name)}`}>{m.name}</Link>
                </li>
              ))}
              <li>
                <Link href="/offers" className="text-sale">Offers</Link>
              </li>
            </ul>
          </nav>
          <main className="flex-1">{children}</main>
          <footer className="bg-ink text-[#cfc6b8] mt-24">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 text-sm leading-8">
              <div>
                <div className="font-display text-2xl tracking-[0.2em] uppercase text-cream mb-2">{STORE.name}</div>
                <p>{STORE.address}</p>
                <p>{STORE.phone} · {STORE.email}</p>
                <p>GSTIN {STORE.gstin}</p>
              </div>
              <div>
                <p className="eyebrow text-cream !text-[11px] mb-2">Shop</p>
                {menus.slice(0, 5).map((m) => (
                  <Link key={m.name} href={`/c/${slugify(m.name)}`} className="block hover:text-gold">{m.name}</Link>
                ))}
              </div>
              <div>
                <p className="eyebrow text-cream !text-[11px] mb-2">Client care</p>
                <Link href="/info/shipping" className="block hover:text-gold">Delivery &amp; pickup</Link>
                <Link href="/info/returns" className="block hover:text-gold">Returns &amp; cancellation</Link>
                <Link href="/account" className="block hover:text-gold">Track your order</Link>
                <Link href="/info/contact" className="block hover:text-gold">Contact us</Link>
              </div>
              <div>
                <p className="eyebrow text-cream !text-[11px] mb-2">The house</p>
                <Link href="/info/about" className="block hover:text-gold">About us</Link>
                <Link href="/info/privacy" className="block hover:text-gold">Privacy policy</Link>
                <Link href="/info/terms" className="block hover:text-gold">Terms of use</Link>
              </div>
            </div>
          </footer>
          {STORE.whatsapp && (
            <a
              href={`https://wa.me/${STORE.whatsapp}`}
              aria-label="Chat on WhatsApp"
              className="fixed right-5 bottom-5 w-13 h-13 rounded-full border border-bronze bg-cream grid place-items-center shadow-sm"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" />
              </svg>
            </a>
          )}
        </CartProvider>
      </body>
    </html>
  );
}
