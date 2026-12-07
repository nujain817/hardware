import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, isAdmin } from "@/lib/auth";
import { isLive, repo } from "@/lib/data";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { signOut } from "../login/actions";

export const metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const { password } = await searchParams;
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const orders = await repo.listOrders({ email: user.email });
  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-8 pt-12">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-10">
        <div>
          <p className="eyebrow text-bronze mb-4">Your account</p>
          <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[52px] leading-[1.02]">{user.name && !user.name.includes("@") ? `Hello, ${user.name.split(" ")[0]}` : "Welcome back"}</h1>
          <p className="text-muted mt-3">{user.email}</p>
          {password === "updated" && <p className="text-sm mt-3" role="status">Your new password is saved.</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdmin(user) && <Link href="/admin" className="btn btn-outline">Store admin</Link>}
          {isLive && <Link href="/reset-password" className="btn btn-outline">Change password</Link>}
          <form action={signOut}><button className="btn btn-outline">Sign out</button></form>
        </div>
      </div>
      <h2 className="eyebrow mb-4">Your orders</h2>
      {orders.length === 0 ? (
        <p className="text-muted">No orders yet.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/account/orders/${o.id}`} className="py-5 flex flex-wrap justify-between gap-4">
                <span>
                  <span className="font-medium">{o.number}</span>
                  <span className="text-muted text-sm ml-3">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </span>
                <span className="text-sm">{STATUS_LABEL[o.status]} · {formatINR(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
