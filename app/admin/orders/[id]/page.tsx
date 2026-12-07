import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { repo, ORDER_STATUSES } from "@/lib/data/exports";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { refundDue } from "@/lib/services/order-updates";
import { whatsappLink } from "@/lib/store-config";
import { RefundForm, StatusForm } from "@/components/admin/order-forms";

const DELIVERY = { pickup: "Store pickup", local: "Local delivery", courier: "Courier" } as const;
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const o = await repo.getOrder((await params).id);
  if (!o) notFound();
  const due = refundDue(o);
  return (
    <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <Link href="/admin" className="text-sm underline">All orders</Link>
        <h2 className="font-display text-4xl mt-4">Order {o.number}</h2>
        <p className="text-muted text-sm mt-1">
          {when(o.createdAt)} · {o.payment === "cod" ? "Cash on delivery" : "Online"}{o.paid ? " · paid" : " · not paid yet"} · {DELIVERY[o.delivery]}
        </p>
        <table className="w-full text-sm mt-8">
          <thead className="text-left text-muted border-b border-line"><tr><th className="py-2 font-normal">Item</th><th className="font-normal">Qty</th><th className="text-right font-normal">Amount</th></tr></thead>
          <tbody className="divide-y divide-line">
            {o.lines.map((l) => (
              <tr key={l.code}><td className="py-3">{l.name}<br /><span className="text-muted">{l.finish} · {l.code}</span></td><td>{l.qty}</td><td className="text-right">{formatINR(l.unitPrice * l.qty)}</td></tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line">
            <tr><td colSpan={2} className="pt-3">Delivery</td><td className="text-right pt-3">{o.deliveryTotal ? formatINR(o.deliveryTotal) : "Free"}</td></tr>
            <tr className="font-medium"><td colSpan={2}>Total (incl. GST)</td><td className="text-right">{formatINR(o.total)}</td></tr>
          </tfoot>
        </table>
        <div className="grid sm:grid-cols-2 gap-8 mt-8 text-sm">
          <div>
            <p className="eyebrow mb-2">Customer</p>
            <p>{o.customer.name}<br />{o.customer.phone}<br />{o.customer.email}</p>
            <a href={whatsappLink(`Hello ${o.customer.name}, about your order ${o.number}: `, `91${o.customer.phone.replace(/\D/g, "").slice(-10)}`)} className="underline mt-2 inline-block" target="_blank" rel="noreferrer">WhatsApp customer</a>
          </div>
          <div>
            <p className="eyebrow mb-2">{o.delivery === "pickup" ? "Pickup" : "Deliver to"}</p>
            <p>{o.address.line1}{o.address.line2 ? <><br />{o.address.line2}</> : null}<br />{o.address.city}, {o.address.state} {o.address.pin}</p>
            {o.gstin && <p className="mt-2">GSTIN {o.gstin}</p>}
          </div>
        </div>
        {o.cancellation && (
          <p className="mt-8 text-sm border border-line bg-sand p-4">
            Cancelled by {o.cancellation.by === "customer" ? "the customer" : "the store"} on {when(o.cancellation.at)}.{o.cancellation.reason ? ` Reason: ${o.cancellation.reason}` : ""}
          </p>
        )}
        <h3 className="eyebrow mt-10 mb-3">History</h3>
        <ol className="text-sm space-y-1.5">
          {(o.history ?? [{ status: o.status, at: o.createdAt, by: "system" as const }]).map((h, i) => (
            <li key={i}>{when(h.at)} · {STATUS_LABEL[h.status]}{h.by === "customer" ? " (by customer)" : ""}</li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col gap-10">
        <section>
          <h3 className="eyebrow mb-4">Update order</h3>
          <StatusForm id={o.id} status={o.status} statuses={ORDER_STATUSES} labels={STATUS_LABEL} tracking={o.tracking} delivery={o.delivery} />
        </section>
        {(due > 0 || o.refund) && (
          <section>
            <h3 className="eyebrow mb-4">Refund</h3>
            {o.refund ? (
              <p className="text-sm">Refunded {formatINR(o.refund.amount)} by {o.refund.method}{o.refund.reference ? ` (ref ${o.refund.reference})` : ""} on {when(o.refund.at)}.</p>
            ) : (
              <>
                <p className="text-sm text-sale mb-4">This order was paid online and then cancelled: {formatINR(due)} to refund. Pay it back in the Razorpay dashboard (or by UPI), then record it here.</p>
                <RefundForm id={o.id} due={due} />
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
