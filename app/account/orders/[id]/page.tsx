import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser, isAdmin } from "@/lib/auth";
import { repo } from "@/lib/data";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { STORE } from "@/lib/store-config";

export const metadata = { title: "Order" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> };

const DELIVERY = { pickup: "Store pickup", local: "Local delivery", courier: "Courier" } as const;

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, { placed }, user] = await Promise.all([params, searchParams, getUser()]);
  if (!user) redirect(`/login?next=/account/orders/${id}`);
  const o = await repo.getOrder(id);
  if (!o || (o.customer.email !== user.email && !isAdmin(user))) notFound();
  return (
    <div className="mx-auto max-w-[800px] px-4 sm:px-8 pt-12">
      {placed && <p className="bg-sand border border-line p-4 mb-8">Thank you. Your order is placed and a confirmation email is on its way.</p>}
      <p className="eyebrow text-bronze">{STATUS_LABEL[o.status]}</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-4xl md:text-5xl mt-2 mb-1">Order {o.number}</h1>
      <p className="text-muted mb-10">
        {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {o.payment === "cod" ? "Cash on delivery" : o.paid ? "Paid online" : "Payment pending"} · {DELIVERY[o.delivery]}
      </p>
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
      <Link href="/account" className="btn btn-outline mt-12">All orders</Link>
    </div>
  );
}
