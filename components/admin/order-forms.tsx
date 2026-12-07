"use client";

import { useActionState, useState } from "react";
import { recordRefund, updateOrderStatus, type OrderActionState } from "@/app/admin/actions";
import type { OrderStatus, OrderTracking } from "@/lib/types";

const Msg = ({ s }: { s: OrderActionState }) =>
  s.error ? <p role="alert" className="text-sm text-sale">{s.error}</p> : s.ok ? <p role="status" className="text-sm text-ok">{s.ok}</p> : null;

/** Status, courier details and "email the customer", on the admin order page. */
export function StatusForm({ id, status, statuses, labels, tracking, delivery }: {
  id: string;
  status: OrderStatus;
  statuses: OrderStatus[];
  labels: Record<OrderStatus, string>;
  tracking?: OrderTracking;
  delivery: "pickup" | "local" | "courier";
}) {
  const [state, action, busy] = useActionState(updateOrderStatus, {});
  const [next, setNext] = useState<OrderStatus>(status);
  const showTracking = delivery === "courier" || Boolean(tracking) || next === "dispatched";
  return (
    <form action={action} className="flex flex-col gap-4 text-sm">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="notifyShown" value="1" />
      <label>Status
        <select name="status" value={next} onChange={(e) => setNext(e.target.value as OrderStatus)} className="field mt-1">
          {statuses.map((s) => <option key={s} value={s}>{labels[s]}</option>)}
        </select>
      </label>
      {showTracking && (
        <fieldset className="grid sm:grid-cols-2 gap-3 border border-line p-4">
          <legend className="eyebrow !text-[10px] px-1">Courier tracking</legend>
          <label>Courier<input name="courier" defaultValue={tracking?.courier} placeholder="e.g. Delhivery" className="field mt-1" /></label>
          <label>Tracking number<input name="trackingNumber" defaultValue={tracking?.number} className="field mt-1" /></label>
          <label className="sm:col-span-2">Tracking link (optional)<input name="trackingUrl" type="url" defaultValue={tracking?.url} placeholder="https://" className="field mt-1" /></label>
        </fieldset>
      )}
      {next === "cancelled" && status !== "cancelled" && (
        <label>Reason for cancelling (shown to you only)<input name="reason" maxLength={300} className="field mt-1" /></label>
      )}
      <label className="flex gap-2 items-center"><input type="checkbox" name="notify" defaultChecked /> Email the customer about this change</label>
      <button className="btn self-start" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      <Msg s={state} />
    </form>
  );
}

/** Records a refund already paid outside the site. */
export function RefundForm({ id, due }: { id: string; due: number }) {
  const [state, action, busy] = useActionState(recordRefund, {});
  return (
    <form action={action} className="grid sm:grid-cols-3 gap-3 text-sm">
      <input type="hidden" name="id" value={id} />
      <label>Amount (₹)<input name="amount" inputMode="decimal" defaultValue={due || ""} className="field mt-1" required /></label>
      <label>Paid by<input name="method" placeholder="Razorpay, UPI, bank" className="field mt-1" required /></label>
      <label>Reference (optional)<input name="reference" className="field mt-1" /></label>
      <label className="sm:col-span-3 flex gap-2 items-center"><input type="checkbox" name="notify" defaultChecked /> Email the customer that the refund is done</label>
      <button className="btn btn-outline self-start" disabled={busy}>{busy ? "Saving…" : "Record refund"}</button>
      <div className="sm:col-span-3"><Msg s={state} /></div>
    </form>
  );
}
