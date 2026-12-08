import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/search-box";
import { Analytics } from "@/components/analytics";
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
import { AuthHashForward } from "@/components/auth-hash-forward";
import { MobileMenu } from "@/components/mobile-menu";
import { Logo } from "@/components/logo";
import { loadShop } from "@/lib/shop";
import { getUser } from "@/lib/auth";
import { signOut } from "./login/actions";
import { isLive } from "@/lib/data";
import { BUY_NOTE, isPlaceholder, QUOTE_MODE, STORE, whatsappDisplay } from "@/lib/store-config";
import { SITE_URL } from "@/lib/seo";
import { slugify } from "@/lib/services/catalog";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${STORE.name} · ${STORE.tagline}`, template: `%s | ${STORE.name}` },
  description: `${STORE.description} ${STORE.categories.join(" · ")}. Kohler, Brizo, Delta, Duravit and more at MRP incl. GST, ${BUY_NOTE}.`,
  applicationName: STORE.name,
  openGraph: { siteName: STORE.name, locale: "en_IN", type: "website", images: [{ url: "/og/store", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  verification: STORE.googleSiteVerification ? { google: STORE.googleSiteVerification } : undefined,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#20211f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ menus, trade }, user] = await Promise.all([loadShop(), getUser()]);
  return (
    <html lang="en-IN">
      <body className="min-h-screen flex flex-col">
        <Analytics />
        {isLive && <AuthHashForward />}
        <CartProvider>
          {!isLive && (
            <div className="bg-bronze text-cream text-center text-xs py-1.5 px-4">
              Preview: sample stock and demo sign-in. Nothing here is a real order or quote.
            </div>
          )}
          <div className="bg-ink text-[#d9d3c9] text-center text-[10px] sm:text-[11px] tracking-[0.22em] uppercase py-2.5 px-4">
            {trade > 0 ? <>Trade prices <span className="text-gold mx-2">·</span> {trade}% off MRP on every piece</> : QUOTE_MODE ? <>Free quotes <span className="text-gold mx-2">·</span> Genuine brands <span className="text-gold mx-2">·</span> GST invoice</> : <>Store pickup <span className="text-gold mx-2">·</span> Cash on delivery <span className="text-gold mx-2">·</span> GST invoice on every order</>}
          </div>
          <div className="sticky top-0 z-40 bg-cream/90 backdrop-blur-md border-b border-line">
            <header className="mx-auto w-full max-w-[1360px] px-4 sm:px-8 py-4 sm:py-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-4">
              <div className="md:hidden">
                <MobileMenu
                  menus={menus.map((m) => ({ name: m.name, href: `/c/${slugify(m.name)}`, count: m.count }))}
                  signedIn={Boolean(user)}
                  storeName={STORE.name}
                  whatsapp={STORE.whatsapp}
                />
              </div>
              <SearchBox id="q" className="hidden md:flex items-center gap-2.5 border-b border-line focus-within:border-ink transition-colors max-w-[260px]" inputClassName="bg-transparent py-2 text-sm outline-none w-full placeholder:text-muted" />
              <Link href="/" className="flex justify-center whitespace-nowrap hover:text-ink">
                <Logo size="md" />
              </Link>
              <nav aria-label="Account" className="flex justify-end items-center gap-3 sm:gap-6 eyebrow !text-[10px] sm:!text-[11px] !tracking-[0.12em] sm:!tracking-[0.2em] whitespace-nowrap">
                <Link href="/contact" className="link-line hidden lg:inline">Contact us</Link>
                <Link href={user ? "/account" : "/login"} className="link-line hidden md:inline">{user ? "Account" : "Sign in"}</Link>
                {user && <form action={signOut} className="hidden md:inline"><button className="link-line uppercase">Log out</button></form>}
                <CartLink />
              </nav>
            </header>
            <nav aria-label="Categories" className="hidden md:block border-t border-line overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Phones/tablets: one row that scrolls from the first item. Desktop: centred, wraps rather than clipping. */}
              <ul className="w-max min-w-full lg:w-auto lg:max-w-[1360px] mx-auto px-4 sm:px-8 py-3.5 flex justify-start lg:flex-wrap lg:justify-center gap-x-6 lg:gap-x-5 xl:gap-x-7 2xl:gap-x-9 gap-y-2.5 eyebrow !text-[11px] lg:!text-[10px] xl:!text-[11px] !tracking-[0.14em] lg:!tracking-[0.1em] xl:!tracking-[0.13em] 2xl:!tracking-[0.2em] whitespace-nowrap">
                {menus.map((m) => (
                  <li key={m.name}>
                    <Link href={`/c/${slugify(m.name)}`} className="link-line">{m.name}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/offers" className="link-line text-sale">Offers</Link>
                </li>
              </ul>
            </nav>
          </div>
          <main className="flex-1">{children}</main>
          <footer className="bg-ink text-[#cfc9bf] mt-28">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 text-sm leading-8">
              <div>
                <div className="mb-6"><Logo tone="cream" size="lg" /></div>
                <p className="leading-6 mb-3 max-w-[300px]">{STORE.description}</p>
                {/* Details still in [brackets] are waiting for the owner and are left out. */}
                {!isPlaceholder(STORE.address) && <p>{STORE.address}</p>}
                {[STORE.phone, STORE.email].some((v) => !isPlaceholder(v)) && <p>{[STORE.phone, STORE.email].filter((v) => !isPlaceholder(v)).join(" · ")}</p>}
                {STORE.whatsapp && <p><a href={`https://wa.me/${STORE.whatsapp}`} className="hover:text-gold">WhatsApp {whatsappDisplay()}</a></p>}
                {!isPlaceholder(STORE.gstin) && <p>GSTIN {STORE.gstin}</p>}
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
                {QUOTE_MODE ? <Link href="/cart" className="block hover:text-gold">Your quote list</Link> : <Link href="/account" className="block hover:text-gold">Track your order</Link>}
                <Link href="/contact" className="block hover:text-gold">Contact us</Link>
                <Link href="/trade" className="block hover:text-gold">Trade accounts</Link>
                <Link href={user ? "/account" : "/login"} className="block hover:text-gold">{user ? "Your account" : "Sign in"}</Link>
              </div>
              <div>
                <p className="eyebrow text-cream !text-[11px] mb-2">The house</p>
                <Link href="/info/about" className="block hover:text-gold">About us</Link>
                <Link href="/info/privacy" className="block hover:text-gold">Privacy policy</Link>
                <Link href="/info/terms" className="block hover:text-gold">Terms of use</Link>
              </div>
            </div>
            <nav aria-label="Brands" className="mx-auto max-w-[1360px] px-4 sm:px-8 pb-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <span className="eyebrow text-cream !text-[11px]">Brands</span>
              {["Kohler", "Brizo", "Delta", "Duravit", "Roca", "Acquaviva", "Schell"].map((b) => (
                <Link key={b} href={`/brand/${slugify(b)}`} className="hover:text-gold">{b}</Link>
              ))}
            </nav>
            <div className="border-t border-[#3f3832]">
              <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-6 flex flex-wrap justify-between gap-3 text-xs text-[#9b9184]">
                <span>© {new Date().getFullYear()} {STORE.name}. All prices are MRP, inclusive of GST.</span>
                <span className="tracking-[0.2em] uppercase">{QUOTE_MODE ? "Prices shown are MRP. Ask us for your best price." : "Cash on delivery"}</span>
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
