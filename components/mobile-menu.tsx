"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  menus: { name: string; href: string; count: number }[];
  signedIn: boolean;
  storeName: string;
  whatsapp: string;
};

/** Phones and small tablets: a hamburger that opens a full-height menu panel. */
export function MobileMenu({ menus, signedIn, storeName, whatsapp }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="md:hidden -ml-2 p-2 text-ink" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h12" /></svg>
      </button>

      {/* Rendered into <body>: the sticky header's blur would otherwise trap a fixed panel inside it. */}
      {mounted && createPortal(
      <div className={`md:hidden fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={close} className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
        <aside
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={`absolute inset-y-0 left-0 w-[86%] max-w-[380px] bg-cream flex flex-col shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-line">
            <span className="font-display text-xl tracking-[0.14em] uppercase">{storeName}</span>
            <button type="button" onClick={close} className="p-2 -mr-2" aria-label="Close menu" tabIndex={open ? 0 : -1}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <form action="/search" onSubmit={close} className="mx-5 mt-5 flex items-center gap-2.5 border-b border-line focus-within:border-ink">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-muted shrink-0" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              <label htmlFor="mq" className="sr-only">Search</label>
              <input id="mq" name="q" placeholder="Search products or codes" tabIndex={open ? 0 : -1} className="bg-transparent py-2.5 text-[15px] outline-none w-full placeholder:text-muted" />
            </form>

            <p className="eyebrow !text-[10px] text-bronze px-5 pt-7 pb-2">Shop</p>
            <ul>
              {menus.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} onClick={close} tabIndex={open ? 0 : -1} className={`flex items-baseline justify-between px-5 py-3.5 border-b border-line/70 hover:bg-sand ${pathname === m.href ? "bg-sand" : ""}`}>
                    <span className="font-display text-[22px] leading-none">{m.name}</span>
                    <span className="text-[11px] text-muted">{m.count}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/offers" onClick={close} tabIndex={open ? 0 : -1} className="flex px-5 py-3.5 border-b border-line/70 hover:bg-sand">
                  <span className="font-display text-[22px] leading-none text-sale">Offers</span>
                </Link>
              </li>
            </ul>

            <div className="px-5 pt-7 pb-8 space-y-4 eyebrow !text-[11px]">
              <Link href={signedIn ? "/account" : "/login"} onClick={close} tabIndex={open ? 0 : -1} className="block">{signedIn ? "Your account" : "Sign in / Create account"}</Link>
              <Link href="/enquiry" onClick={close} tabIndex={open ? 0 : -1} className="block">Can&apos;t find a product?</Link>
              <Link href="/info/contact" onClick={close} tabIndex={open ? 0 : -1} className="block">Visit the showroom</Link>
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1} className="block text-bronze">Chat on WhatsApp</a>
              )}
            </div>
          </div>
        </aside>
      </div>,
      document.body)}
    </>
  );
}
