"use client";

import { useActionState, useRef } from "react";
import Link from "next/link";
import { submitEnquiry, type EnquiryState } from "@/app/enquiry/actions";
import { whatsappLink } from "@/lib/store-config";

const LABELS: [string, string][] = [
  ["lookingFor", "Looking for"],
  ["brand", "Brand"],
  ["quantity", "Quantity"],
  ["details", "Details"],
  ["name", "Name"],
  ["phone", "Mobile"],
  ["city", "City"],
];

function message(form: HTMLFormElement | null, ref?: string): string {
  const data = form ? new FormData(form) : new FormData();
  const lines = LABELS.map(([k, label]) => [label, String(data.get(k) ?? "").trim()]).filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`);
  return [`Hello, I have a product enquiry${ref ? ` (ref ${ref})` : ""}.`, "", ...lines].join("\n");
}

export function EnquiryForm({ lookingFor = "", source = "", whatsapp = "" }: { lookingFor?: string; source?: string; whatsapp?: string }) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, {});
  const formRef = useRef<HTMLFormElement>(null);
  const sent = useRef("");
  const v = state.values ?? {};

  if (state.ok)
    return (
      <div className="bg-sand border border-line p-10 text-center" role="status">
        <p className="eyebrow text-bronze mb-4">Enquiry received</p>
        <p className="font-display text-4xl mb-4">Thank you. We&apos;re on it.</p>
        <p className="text-muted max-w-[460px] mx-auto leading-relaxed">
          We&apos;ll check with our brands and call or WhatsApp you, usually within one working day.
          {state.ok !== "received" && <> Your reference is <b className="text-ink">{state.ok}</b>.</>}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          {whatsapp && (
            <a href={whatsappLink((sent.current || "Hello, I have a product enquiry.").replace("enquiry.", state.ok === "received" ? "enquiry." : `enquiry (ref ${state.ok}).`), whatsapp)} target="_blank" rel="noopener" className="btn !bg-[#1f6f4a] !border-[#1f6f4a] hover:!bg-[#185a3c]">Also send on WhatsApp</a>
          )}
          <Link href="/" className="btn btn-outline">Continue browsing</Link>
        </div>
      </div>
    );

  return (
    <form key={state.tries ?? 0} ref={formRef} action={(fd) => { sent.current = message(formRef.current); return action(fd); }} className="grid gap-5 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">What are you looking for?
        <input name="lookingFor" required defaultValue={v.lookingFor ?? lookingFor} placeholder="e.g. Brizo Litze rain shower in brushed bronze" className="field mt-1" />
      </label>
      <label className="text-sm">Brand (if you know it)<input name="brand" defaultValue={v.brand} className="field mt-1" placeholder="Any brand" /></label>
      <label className="text-sm">Quantity<input name="quantity" defaultValue={v.quantity} className="field mt-1" placeholder="e.g. 2 pieces" /></label>
      <label className="text-sm sm:col-span-2">Anything else that helps (optional)
        <textarea name="details" defaultValue={v.details} rows={4} className="field mt-1 !min-h-[110px]" placeholder="Product code, size, finish, a link to a photo, or when you need it" />
      </label>
      <label className="text-sm">Your name<input name="name" defaultValue={v.name} required className="field mt-1" autoComplete="name" /></label>
      <label className="text-sm">Mobile number<input name="phone" defaultValue={v.phone} required className="field mt-1" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" /></label>
      <label className="text-sm">Email (optional)<input name="email" defaultValue={v.email} type="email" className="field mt-1" autoComplete="email" /></label>
      <label className="text-sm">City<input name="city" defaultValue={v.city} className="field mt-1" autoComplete="address-level2" /></label>
      <input type="hidden" name="source" value={source} />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {state.errors && (
        <ul className="sm:col-span-2 text-sale text-sm space-y-1" role="alert">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-5 mt-2">
        <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send enquiry"}</button>
        {whatsapp && (
          <button
            type="button"
            className="btn btn-outline gap-2.5 !border-[#1f6f4a] !text-[#1f6f4a] hover:!bg-[#1f6f4a] hover:!text-cream"
            onClick={() => {
              const f = formRef.current;
              if (f && !f.reportValidity()) return;
              window.open(whatsappLink(message(f), whatsapp), "_blank", "noopener");
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" /></svg>
            Send on WhatsApp
          </button>
        )}
        <p className="text-xs text-muted w-full">We only use your number to reply about this enquiry.</p>
      </div>
    </form>
  );
}
