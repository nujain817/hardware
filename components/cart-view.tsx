"use client";

import Link from "next/link";
import { useCart } from "./cart-context";
import { inr, useQuote } from "./use-quote";
import { ProductArt } from "./product-art";
import { QuoteForm, QuoteThanks, type Customer } from "./quote-form";
import { SaveListForm } from "./saved-lists";
import { useEffect, useState } from "react";
import { QUOTE_MODE } from "@/lib/store-config";

/** Most pieces one line of a quote can ask for. */
const QUOTE_MAX = 999;

export function CartView({ user = null, listNames = null }: { user?: Customer; listNames?: string[] | null }) {
  const { lines, ready, setQty, remove } = useCart();
  const quote = useQuote(lines, ready);
  const [sent, setSent] = useState<{ reference: string; whatsapp: string } | null>(null);
  // The thank-you is short: bring it into view (on phones the form sits far down the page).
  useEffect(() => { if (sent) window.scrollTo({ top: 0 }); }, [sent]);
  if (sent) return <QuoteThanks {...sent} signedIn={Boolean(user)} />;
  if (!ready || (lines.length && !quote)) return <p className="text-muted">Loading your {QUOTE_MODE ? "list" : "bag"}…</p>;
  if (!lines.length)
    return (
      <div className="py-10">
        <p className="font-display text-3xl mb-3">{QUOTE_MODE ? "Your quote list is empty." : "Your bag is empty."}</p>
        <p className="text-muted mb-8">{QUOTE_MODE ? "Add the pieces you need, then send the list and we'll come back with our best price." : "Start with a finish, and we'll show you everything made in it."}</p>
        <Link href="/" className="btn">Continue shopping</Link>
      </div>
    );
  // A quote can ask for more than is on the shelf: the store can order it in.
  const max = (stock: number) => (QUOTE_MODE ? QUOTE_MAX : stock);
  const problems = quote!.items.filter((i) => !i.available || (!QUOTE_MODE && i.qty > i.stock));
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_340px]">
      <div>
      <ul className="divide-y divide-line border-y border-line">
        {quote!.items.map((i) => (
          <li key={i.code} className="py-6 flex flex-wrap gap-5 items-center">
            {i.available ? (
              <>
                <Link href={`/p/${i.slug}`} className="group w-24 sm:w-28 shrink-0"><ProductArt product={i} className="aspect-square" /></Link>
                <div className="flex-1 min-w-[180px]">
                  <p className="eyebrow !text-[11px] text-bronze">{i.brand}</p>
                  <Link href={`/p/${i.slug}`} className="font-display text-xl">{i.name}</Link>
                  <p className="text-sm text-muted">{i.finish} · {i.code}</p>
                  {QUOTE_MODE ? (
                    <p className={`text-xs mt-1 ${i.qty > i.stock ? "text-bronze" : "text-ok"}`}>{i.qty <= i.stock ? "In stock" : i.stock ? `${i.stock} in stock, the rest to order in` : "To order in: we'll tell you how long it takes"}</p>
                  ) : (
                    i.qty > i.stock && <p className="text-sm text-sale mt-1">{i.stock ? `Only ${i.stock} left. Please lower the quantity.` : "Out of stock now."}</p>
                  )}
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex h-11 border border-line bg-white">
                    <button type="button" aria-label={`Fewer ${i.name}`} className="qty-btn" disabled={i.qty <= 1} title={i.qty <= 1 ? "Use Remove to take it out of your bag" : undefined} onClick={() => setQty(i.code, i.qty - 1)}>−</button>
                    <span className="w-10 grid place-items-center" aria-live="polite">{i.qty}</span>
                    <button type="button" aria-label={`More ${i.name}`} className="qty-btn" disabled={i.qty >= max(i.stock)} onClick={() => setQty(i.code, i.qty + 1)}>+</button>
                  </div>
                  {!QUOTE_MODE && i.stock > 0 && i.qty >= i.stock && <p className="text-[11px] text-bronze">Only {i.stock} in stock</p>}
                </div>
                <div className="w-28 text-right">
                  <p>{inr(i.price * i.qty)}</p>
                  {i.price < i.mrp && <s className="text-xs text-muted">{inr(i.mrp * i.qty)}</s>}
                </div>
              </>
            ) : (
              <p className="flex-1 text-sm text-muted">Item {i.code} is no longer available.</p>
            )}
            <button type="button" className="text-xs underline text-muted" onClick={() => remove(i.code)}>Remove</button>
          </li>
        ))}
      </ul>
      {QUOTE_MODE && listNames && <SaveListForm names={listNames} />}
      {QUOTE_MODE && !listNames && <p className="text-sm text-muted mt-6"><Link href="/login?next=/cart" className="underline">Sign in</Link> to save this list for a project and send it later.</p>}
      </div>
      {QUOTE_MODE ? (
        <aside className="bg-sand border border-line p-7 h-fit lg:sticky lg:top-40">
          <p className="eyebrow mb-5">Get your best price</p>
          <p className="flex justify-between"><span>At website prices</span><span>{inr(quote!.subtotal)}</span></p>
          <p className="text-xs text-muted mt-2 mb-6">Includes GST. Send us the list and we&apos;ll reply with our best price, delivery cost and timing.</p>
          <QuoteForm user={user} onSent={(reference, whatsapp) => setSent({ reference, whatsapp })} />
        </aside>
      ) : (
      <aside className="bg-sand border border-line p-7 h-fit lg:sticky lg:top-40">
        <p className="eyebrow mb-5">Summary</p>
        <p className="flex justify-between"><span>Subtotal</span><span>{inr(quote!.subtotal)}</span></p>
        <p className="text-xs text-muted mt-2">Prices include GST. Delivery is worked out at checkout from your PIN code.</p>
        <Link href="/checkout" aria-disabled={problems.length > 0} className={`btn w-full mt-6 ${problems.length ? "pointer-events-none opacity-45" : ""}`}>Checkout</Link>
        {problems.length > 0 && <p className="text-xs text-sale mt-3">Fix the items marked above to continue.</p>}
        <p className="text-xs text-muted mt-4 text-center">You&apos;ll sign in or create an account at checkout.</p>
      </aside>
      )}
    </div>
  );
}
