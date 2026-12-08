"use client";

import { useActionState } from "react";
import { applyTrade, type TradeState } from "@/app/trade/actions";
import { PROFESSIONS } from "@/lib/trade";

/** Application for trade prices: firm, profession, contact. Owner approves it in the admin. */
export function TradeForm({ prefill }: { prefill: { name: string; phone: string } }) {
  const [state, action, busy] = useActionState<TradeState, FormData>(applyTrade, {});
  const v = state.values ?? {};
  if (state.ok)
    return (
      <div role="status" className="bg-sand border border-line p-8">
        <p className="eyebrow text-bronze mb-3">Application received</p>
        <p className="font-display text-3xl mb-3">Thank you. We&apos;ll be in touch.</p>
        <p className="text-muted">We usually check new trade accounts within one working day. Once approved, sign in and every price on the site shows your trade price.</p>
      </div>
    );
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2 text-sm">
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input name="website2" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="sm:col-span-2">Firm or company name<input name="company" required defaultValue={v.company} className="field mt-1" autoComplete="organization" /></label>
      <label>What do you do?
        <select name="profession" required defaultValue={v.profession ?? ""} className="field mt-1">
          <option value="" disabled>Choose one</option>
          {PROFESSIONS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label>City<input name="city" required defaultValue={v.city} className="field mt-1" autoComplete="address-level2" /></label>
      <label>Your name<input name="name" required defaultValue={v.name ?? prefill.name} className="field mt-1" autoComplete="name" /></label>
      <label>Mobile number<input name="phone" required inputMode="tel" defaultValue={v.phone ?? prefill.phone} className="field mt-1" autoComplete="tel" placeholder="10-digit mobile" /></label>
      <label>GSTIN (optional)<input name="gstin" maxLength={15} defaultValue={v.gstin} className="field mt-1 uppercase" /></label>
      <label>Website or portfolio (optional)<input name="website" defaultValue={v.website} className="field mt-1" placeholder="https://" /></label>
      {state.errors && <ul role="alert" className="sm:col-span-2 text-sale space-y-1">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="sm:col-span-2"><button className="btn" disabled={busy}>{busy ? "Sending…" : "Apply for trade prices"}</button></div>
    </form>
  );
}
