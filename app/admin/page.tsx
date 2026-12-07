import { requireAdmin } from "@/lib/admin-guard";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QUOTE_MODE } from "@/lib/store-config";
import { repo, ORDER_STATUSES } from "@/lib/data/exports";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { setOrderStatus } from "./actions";
import { refundDue } from "@/lib/services/order-updates";

type Props = { searchParams: Promise<{ status?: string }> };

export default async function AdminOrders({ searchParams }: Props) {
  await requireAdmin();
  // Quote mode takes no online orders: the admin opens on the leads.
  if (QUOTE_MODE) redirect("/admin/enquiries");
  const { status } = await searchParams;
  const all = await repo.listOrders();
  const orders = status ? all.filter((o) => o.status === status) : all.filter((o) => o.status !== "pending_payment");
  const open = all.filter((o) => o.status === "placed" || o.status === "packed").length;
  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-6 text-sm">
        <Link href="/admin" className={!status ? "font-medium text-bronze" : ""}>All ({all.filter((o) => o.status !== "pending_payment").length})</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin?status=${s}`} className={status === s ? "font-medium text-bronze" : ""}>
            {STATUS_LABEL[s]} ({all.filter((o) => o.status === s).length})
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted mb-6">Open an order to add courier tracking, record a refund or see its history. Changing a status here emails the customer at packed, dispatched, delivered and cancelled. {open} orders waiting to be dispatched. Their items are held back from the stock shown on the website.</p>
      {orders.length === 0 ? (
        <p className="text-muted">No orders here yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="text-left text-muted border-b border-line">
              <tr><th className="py-2 font-normal">Order</th><th className="font-normal">Customer</th><th className="font-normal">Items</th><th className="font-normal">Total</th><th className="font-normal">Payment</th><th className="font-normal">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id} className="align-top">
                  <td className="py-3"><Link href={`/admin/orders/${o.id}`} className="underline">{o.number}</Link><br /><span className="text-muted">{new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span></td>
                  <td>{o.customer.name}<br /><span className="text-muted">{o.customer.phone} · {o.address.pin}</span></td>
                  <td>{o.lines.map((l) => <div key={l.code}>{l.qty} × {l.code}</div>)}</td>
                  <td>{formatINR(o.total)}</td>
                  <td>{o.payment === "cod" ? "COD" : "Online"}{o.paid ? " · paid" : ""}{refundDue(o) > 0 && <><br /><span className="text-sale">Refund due</span></>}{o.refund && <><br /><span className="text-muted">Refunded</span></>}</td>
                  <td>
                    <form action={setOrderStatus} className="flex gap-2">
                      <input type="hidden" name="id" value={o.id} />
                      <label className="sr-only" htmlFor={`st-${o.id}`}>Status</label>
                      <select id={`st-${o.id}`} name="status" defaultValue={o.status} className="field !min-h-9 !py-1 !w-auto">
                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                      <button className="text-xs underline">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
