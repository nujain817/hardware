import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser, isAdmin } from "@/lib/auth";
import { repo } from "@/lib/data";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { STORE } from "@/lib/store-config";
import { canCustomerCancel } from "@/lib/services/order-updates";
import { cancelOrder } from "../../actions";
import { TrackPurchase } from "@/components/track-purchase";

export const metadata = { title: "Order" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string; cancel?: string }> };

const STEPS = ["placed", "packed", "dispatched", "delivered"] as const;

const DELIVERY = { pickup: "Store pickup", local: "Local delivery", courier: "Courier" } as const;

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, { placed, cancel }, user] = await Promise.all([params, searchParams, getUser()]);
  if (!user) redirect(`/login?next=/account/orders/${id}`);
  const o = await repo.getOrder(id);
  if (!o || (o.customer.email !== user.email && !isAdmin(user))) notFound();
  return (
    <div className="mx-auto max-w-[800px] px-4 sm:px-8 pt-12">
      {placed && <TrackPurchase id={o.number} value={o.total} items={o.lines.map((l) => ({ item_id: l.code, item_name: l.name, price: l.unitPrice, quantity: l.qty }))} />}
      {placed && <p className="bg-sand border border-line p-4 mb-8">Thank you. Your order is placed and a confirmation email is on its way.</p>}
      {cancel === "done" && <p role="status" className="bg-sand border border-line p-4 mb-8">Your order is cancelled. We&apos;ve emailed you a confirmation.{o.payment === "online" && o.paid ? " Your refund will follow in a few working days." : ""}</p>}
      {cancel === "late" && <p role="alert" className="bg-sand border border-line p-4 mb-8">This order has already left our store, so it can&apos;t be cancelled online. Please call or WhatsApp us.</p>}
      <p className="eyebrow text-bronze">{STATUS_LABEL[o.status]}</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-4xl md:text-5xl mt-2 mb-1">Order {o.number}</h1>
      <p className="text-muted mb-10">
        {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {o.payment === "cod" ? "Cash on delivery" : o.paid ? "Paid online" : "Payment pending"} · {DELIVERY[o.delivery]}
      </p>
      {o.status !== "cancelled" && o.status !== "pending_payment" && (
        <ol aria-label="Order progress" className="grid grid-cols-4 gap-2 mb-10 text-[11px] sm:text-xs text-center">
          {STEPS.map((s, i) => {
            const done = STEPS.indexOf(o.status as (typeof STEPS)[number]) >= i;
            const at = o.history?.findLast((h) => h.status === s)?.at;
            return (
              <li key={s} className={done ? "text-ink" : "text-muted"}>
                <span className={`block h-1 mb-2 ${done ? "bg-bronze" : "bg-line"}`} aria-hidden="true" />
                {s === "delivered" && o.delivery === "pickup" ? "Collected" : STATUS_LABEL[s]}
                {done && at && <span className="block text-muted">{new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span>}
                <span className="sr-only">{done ? " (done)" : " (not yet)"}</span>
              </li>
            );
          })}
        </ol>
      )}
      {o.tracking && (
        <div className="border border-line bg-white/60 p-5 mb-10 text-sm">
          <p className="eyebrow mb-2">Tracking</p>
          <p>{o.tracking.courier} · <span className="font-medium">{o.tracking.number}</span></p>
          {o.tracking.url && <a href={o.tracking.url} target="_blank" rel="noreferrer" className="btn btn-outline mt-4">Track your parcel</a>}
        </div>
      )}
      {o.status === "cancelled" && o.payment === "online" && o.paid && (
        <p className="border border-line bg-sand p-4 mb-10 text-sm">
          {o.refund ? `Refunded ${formatINR(o.refund.amount)} by ${o.refund.method} on ${new Date(o.refund.at).toLocaleDateString("en-IN", { dateStyle: "medium" })}.` : "Your refund is being processed. We'll email you when it's done."}
        </p>
      )}
      <table className="w-full text-sm">
        <thead className="text-left text-muted border-b border-line"><tr><th className="py-2 font-normal">Item</th><th className="font-normal">Qty</th><th className="text-right font-normal">Amount</th></tr></thead>
        <tbody className="divide-y divide-line">
          {o.lines.map((l) => (
            <tr key={l.code}><td className="py-3">{l.name}<br /><span className="text-muted">{l.finish} · {l.code}</span></td><td>{l.qty}</td><td className="text-right">{formatINR(l.unitPrice * l.qty)}</td></tr>
          ))}
        </tbody>
        <tfoot className="border-t border-line">
          <tr><td className="pt-3" colSpan={2}>Subtotal</td><td className="text-right pt-3">{formatINR(o.subtotal)}</td></tr>
          <tr><td colSpan={2}>Delivery</td><td className="text-right">{o.deliveryTotal ? formatINR(o.deliveryTotal) : "Free"}</td></tr>
          <tr className="font-medium"><td colSpan={2} className="pt-2">Total (incl. GST)</td><td className="text-right pt-2">{formatINR(o.total)}</td></tr>
        </tfoot>
      </table>
      <div className="grid sm:grid-cols-2 gap-8 mt-10 text-sm">
        <div>
          <p className="eyebrow mb-2">{o.delivery === "pickup" ? "Pickup" : "Deliver to"}</p>
          {o.delivery === "pickup" ? <p>{STORE.address}</p> : <p>{o.customer.name}<br />{o.address.line1}{o.address.line2 ? <><br />{o.address.line2}</> : null}<br />{o.address.city}, {o.address.state} {o.address.pin}</p>}
          <p className="mt-1">{o.customer.phone}</p>
        </div>
        {o.gstin && <div><p className="eyebrow mb-2">GSTIN</p><p>{o.gstin}</p></div>}
      </div>
      {canCustomerCancel(o) && o.customer.email === user.email && (
        <details className="mt-12 border border-line p-5 text-sm">
          <summary className="cursor-pointer font-medium">Cancel this order</summary>
          <form action={cancelOrder} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="id" value={o.id} />
            <p className="text-muted">You can cancel until the order leaves our store.{o.payment === "online" && o.paid ? " Your payment will be refunded to the way you paid." : ""}</p>
            <label>Reason (optional)
              <select name="reason" className="field mt-1" defaultValue="">
                <option value="">Prefer not to say</option>
                <option>Ordered by mistake</option>
                <option>Found a better price</option>
                <option>Need a different finish or size</option>
                <option>Delivery takes too long</option>
                <option>Other</option>
              </select>
            </label>
            <button className="btn btn-outline self-start">Yes, cancel my order</button>
          </form>
        </details>
      )}
      <Link href="/account" className="btn btn-outline mt-12">All orders</Link>
    </div>
  );
}
