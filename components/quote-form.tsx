"use client";

import { useActionState, useEffect } from "react";
import { requestQuote, type QuoteState } from "@/app/quote/actions";
import { useCart } from "./cart-context";
import { whatsappLink } from "@/lib/store-config";

/** Name, mobile and how to reach them: sends the quote list as a lead. No sign-in, no payment. */
export function QuoteForm({ onSent }: { onSent: (reference: string) => void }) {
  const { lines, clear } = useCart();
  const [state, action, busy] = useActionState<QuoteState, FormData>(requestQuote, {});
  const v = state.values ?? {};

  useEffect(() => {
    if (!state.ok) return;
    onSent(state.ok);
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <form action={action} className="flex flex-col gap-3 text-sm">
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label>Your name<input name="name" required autoComplete="name" defaultValue={v.name} className="field mt-1" /></label>
      <label>Mobile number<input name="phone" required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" defaultValue={v.phone} className="field mt-1" /></label>
      <label>Email (optional)<input name="email" type="email" autoComplete="email" defaultValue={v.email} className="field mt-1" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>City<input name="city" autoComplete="address-level2" defaultValue={v.city} className="field mt-1" /></label>
        <label>Delivery PIN<input name="pin" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={v.pin} className="field mt-1" /></label>
      </div>
      <fieldset>
        <legend className="mb-1.5">How should we reply?</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {([["call", "Call me"], ["whatsapp", "WhatsApp"], ["email", "Email"]] as const).map(([val, label]) => (
            <label key={val} className="flex items-center gap-2"><input type="radio" name="contactBy" value={val} defaultChecked={(v.contactBy || "call") === val} /> {label}</label>
          ))}
        </div>
      </fieldset>
      <label>Anything else? (optional)<textarea name="details" rows={3} defaultValue={v.details} placeholder="e.g. site address, timeline, installation needed" className="field mt-1 !min-h-[80px]" /></label>
      {state.errors && <ul role="alert" className="text-sale">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <button className="btn w-full mt-2" disabled={busy || !lines.length}>{busy ? "Sending…" : "Request a quote"}</button>
      <p className="text-xs text-muted text-center">No payment or sign-in needed.</p>
    </form>
  );
}

/** Shown after the request is sent (the list itself is emptied). */
export function QuoteThanks({ reference }: { reference: string }) {
  return (
    <div role="status" className="flex flex-col gap-4 max-w-[560px] py-6">
      <p className="font-display text-4xl leading-tight">Thank you. Your request is with us.</p>
      {reference !== "received" && <p>Your reference is <b>{reference}</b>.</p>}
      <p className="text-muted">We&apos;ll come back to you with our best price, the delivery cost and timing.</p>
      <div className="flex flex-wrap gap-3">
        <a href={whatsappLink(`Hello, I've sent quote request ${reference} on your website.`)} target="_blank" rel="noreferrer" className="btn">Talk to us on WhatsApp now</a>
        <a href="/" className="btn btn-outline">Continue browsing</a>
      </div>
    </div>
  );
}
