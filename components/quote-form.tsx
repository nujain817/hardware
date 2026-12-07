"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { requestQuote, type QuoteState } from "@/app/quote/actions";
import { useCart } from "./cart-context";
import { whatsappLink } from "@/lib/store-config";

export type Customer = { name: string; email: string; phone?: string } | null;

/**
 * Sends the quote list as a lead. Customers sign in first (the list is kept), so every lead
 * is tied to a real account; name and mobile come filled in from the account.
 */
export function QuoteForm({ user, onSent }: { user: Customer; onSent: (reference: string, whatsapp: string) => void }) {
  const { lines, clear } = useCart();
  const [state, action, busy] = useActionState<QuoteState, FormData>(requestQuote, {});
  const v = state.values ?? {};

  useEffect(() => {
    if (!state.ok) return;
    onSent(state.ok, state.whatsapp ?? "");
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  if (!user)
    return (
      <div className="flex flex-col gap-3 text-sm">
        <p>Sign in to send your list. It takes a minute, and your list stays here.</p>
        <Link href="/login?next=/cart" className="btn w-full">Sign in to send</Link>
        <Link href="/login?mode=signup&next=/cart" className="btn btn-outline w-full">Create an account</Link>
      </div>
    );

  const name = v.name ?? (user.name.includes("@") ? "" : user.name);
  return (
    <form action={action} className="flex flex-col gap-3 text-sm">
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <p className="text-xs text-muted">Signed in as {user.email}</p>
      <label>Your name<input name="name" required autoComplete="name" defaultValue={name} className="field mt-1" /></label>
      <label>Mobile number<input name="phone" required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" defaultValue={v.phone ?? user.phone ?? ""} className="field mt-1" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>City<input name="city" autoComplete="address-level2" defaultValue={v.city} className="field mt-1" /></label>
        <label>Delivery PIN<input name="pin" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={v.pin} className="field mt-1" /></label>
      </div>
      <fieldset>
        <legend className="mb-1.5">How should we reply?</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {([["whatsapp", "WhatsApp"], ["call", "Call me"]] as const).map(([val, label]) => (
            <label key={val} className="flex items-center gap-2"><input type="radio" name="contactBy" value={val} defaultChecked={(v.contactBy || "whatsapp") === val} /> {label}</label>
          ))}
        </div>
      </fieldset>
      <label>Anything else? (optional)<textarea name="details" rows={3} defaultValue={v.details} placeholder="e.g. site address, timeline, installation needed" className="field mt-1 !min-h-[80px]" /></label>
      {state.errors && <ul role="alert" className="text-sale">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <button className="btn w-full mt-2" disabled={busy || !lines.length}>{busy ? "Sending…" : "Send quote request"}</button>
      <p className="text-xs text-muted text-center">No payment online. We reply with our best price.</p>
    </form>
  );
}

const WA_GREEN = "!bg-[#1f6f4a] !border-[#1f6f4a] hover:!bg-[#185a3c]";

/** Shown after the request is sent (the list itself is emptied). */
export function QuoteThanks({ reference, whatsapp }: { reference: string; whatsapp: string }) {
  const text = whatsapp || `Hello, I've sent quote request ${reference} on your website.`;
  return (
    <div role="status" className="flex flex-col gap-4 max-w-[600px] py-6">
      <p className="eyebrow text-bronze">Request received</p>
      <p className="font-display text-4xl leading-tight">Thank you. Your request is with us.</p>
      {reference !== "received" && <p>Your reference is <b>{reference}</b>. You can see it any time under <Link href="/account" className="underline">Your account</Link>.</p>}
      <div className="flex flex-wrap gap-3">
        <a href={whatsappLink(text)} target="_blank" rel="noreferrer" className={`btn gap-2.5 ${WA_GREEN}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" /></svg>
          Send on WhatsApp
        </a>
        <Link href="/" className="btn btn-outline">Continue browsing</Link>
      </div>
      <p className="text-muted">For the quickest reply, send it on WhatsApp too: the message is written for you. We&apos;ll come back with our best price, the delivery cost and timing.</p>
    </div>
  );
}
