"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { submitEnquiry, type EnquiryState } from "@/app/enquiry/actions";
import { whatsappLink } from "@/lib/store-config";

type Prefill = { name?: string; phone?: string; email?: string };

const WA_GREEN = "!bg-[#1f6f4a] !border-[#1f6f4a] hover:!bg-[#185a3c]";
const WaIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" /></svg>
);

/** Phone photos are large: shrink to 1600 px JPEG in the browser before sending. Falls back to the original. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 600_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** Contact us: for a product that isn't on the site. Lands in the admin as a lead and alerts the owner. */
export function EnquiryForm({ lookingFor = "", source = "", whatsapp = "", prefill = {} }: { lookingFor?: string; source?: string; whatsapp?: string; prefill?: Prefill }) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, {});
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const v = state.values ?? {};
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state.ok) done.current?.scrollIntoView({ block: "center" }); }, [state.ok]);

  if (state.ok)
    return (
      <div ref={done} className="bg-sand border border-line p-8 sm:p-10 text-center scroll-mt-40" role="status">
        <p className="eyebrow text-bronze mb-4">Request received</p>
        <p className="font-display text-4xl mb-4">Thank you. We&apos;re on it.</p>
        <p className="text-muted max-w-[460px] mx-auto leading-relaxed">
          We&apos;ll check with our brands and call or WhatsApp you, usually within one working day.
          {state.ok !== "received" && <> Your reference is <b className="text-ink">{state.ok}</b>.</>}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          {whatsapp && state.whatsapp && (
            <a href={whatsappLink(state.whatsapp, whatsapp)} target="_blank" rel="noopener" className={`btn gap-2.5 ${WA_GREEN}`}><WaIcon /> Send on WhatsApp too</a>
          )}
          <Link href="/" className="btn btn-outline">Continue browsing</Link>
        </div>
      </div>
    );

  return (
    <form
      key={state.tries ?? 0}
      action={(fd) => {
        if (photo) fd.set("photo", photo);
        else fd.delete("photo");
        return action(fd);
      }}
      className="grid gap-5 sm:grid-cols-2"
    >
      <label className="text-sm sm:col-span-2">What product do you need?
        <input name="lookingFor" required defaultValue={v.lookingFor ?? lookingFor} placeholder="e.g. Brizo Litze rain shower in brushed bronze" className="field mt-1" />
      </label>
      <label className="text-sm sm:col-span-2">Details (optional)
        <textarea name="details" defaultValue={v.details} rows={3} className="field mt-1 !min-h-[90px]" placeholder="Brand, size, finish, quantity, or when you need it" />
      </label>
      <label className="text-sm">Link to the product (optional)
        <input name="link" type="url" defaultValue={v.link} className="field mt-1" placeholder="https://" />
      </label>
      <div className="text-sm">
        <span>Photo (optional)</span>
        <label className="field mt-1 flex items-center gap-3 cursor-pointer">
          {preview ? <img src={preview} alt="" className="w-9 h-9 object-cover" /> : <span aria-hidden="true" className="text-muted">＋</span>}
          <span className="truncate text-muted">{photo ? photo.name : "Add a photo or screenshot"}</span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const small = await shrink(f);
              setPhoto(small);
              setPreview(URL.createObjectURL(small));
            }}
          />
        </label>
        {photo && <button type="button" className="text-xs underline text-muted mt-1" onClick={() => { setPhoto(null); setPreview(""); }}>Remove photo</button>}
      </div>
      <label className="text-sm">Your name<input name="name" defaultValue={v.name ?? prefill.name} required className="field mt-1" autoComplete="name" /></label>
      <label className="text-sm">Mobile number<input name="phone" defaultValue={v.phone ?? prefill.phone} required className="field mt-1" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" /></label>
      <label className="text-sm">Email (optional)<input name="email" defaultValue={v.email ?? prefill.email} type="email" className="field mt-1" autoComplete="email" /></label>
      <label className="text-sm">City<input name="city" defaultValue={v.city} className="field mt-1" autoComplete="address-level2" /></label>
      <input type="hidden" name="source" value={source} />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {state.errors && (
        <ul className="sm:col-span-2 text-sale text-sm space-y-1" role="alert">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-5 mt-2">
        <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send request"}</button>
        <p className="text-xs text-muted">We only use your number to reply about this request.</p>
      </div>
    </form>
  );
}
