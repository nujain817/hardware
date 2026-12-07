"use client";

import { useActionState, useState } from "react";
import { requestStockAlert, type NotifyState } from "@/app/enquiry/actions";

/** "Notify me when it's back in stock", on an out-of-stock product page. */
export function NotifyForm({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, busy] = useActionState<NotifyState, FormData>(requestStockAlert, {});
  if (state.ok)
    return <p role="status" className="text-sm">Thank you. We&apos;ll email you as soon as it&apos;s back in stock.</p>;
  if (!open)
    return <button type="button" className="btn btn-outline" onClick={() => setOpen(true)}>Notify me when it&apos;s back</button>;
  return (
    <form action={action} className="grid sm:grid-cols-3 gap-3 w-full text-sm">
      <input type="hidden" name="code" value={code} />
      {/* Hidden field real people never fill in: catches bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label>Name<input name="name" required autoComplete="name" defaultValue={state.values?.name} className="field mt-1" /></label>
      <label>Mobile<input name="phone" required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" defaultValue={state.values?.phone} className="field mt-1" /></label>
      <label>Email<input name="email" type="email" required autoComplete="email" defaultValue={state.values?.email} className="field mt-1" /></label>
      <button className="btn sm:col-span-3" disabled={busy}>{busy ? "Saving…" : "Email me when it's back"}</button>
      {state.errors && <ul role="alert" className="sm:col-span-3 text-sale">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    </form>
  );
}
