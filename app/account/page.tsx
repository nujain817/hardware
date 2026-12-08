import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, isAdmin } from "@/lib/auth";
import { isLive, repo } from "@/lib/data";
import { formatINR } from "@/lib/services/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { updateProfile } from "./actions";
import { QUOTE_MODE } from "@/lib/store-config";
import { currentAccount } from "@/lib/accounts";
import { loadShop } from "@/lib/shop";
import { displayName } from "@/lib/services/catalog";
import { deleteList } from "../lists/actions";
import { SendListButton } from "@/components/saved-lists";

const REQUEST_STATUS = { new: "Received", contacted: "We've been in touch", closed: "Closed" } as const;
const PROFILE_MSG: Record<string, string> = { saved: "Your details are saved.", name: "Please enter your name.", phone: "Enter a 10-digit mobile number." };

export const metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ password?: string; profile?: string }> }) {
  const { password, profile } = await searchParams;
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const [{ account }, shop] = await Promise.all([currentAccount(), loadShop()]);
  const t = account?.trade;
  const lists = account?.lists ?? [];
  const [orders, requests] = QUOTE_MODE
    ? [[], (await repo.listEnquiries()).filter((e) => e.account === user.email && e.kind !== "notify")]
    : [await repo.listOrders({ email: user.email }), []];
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
        </div>
      </div>
      {QUOTE_MODE ? (
        <>
          {t?.status === "approved" ? (
            <p className="border border-line bg-sand p-5 mb-12 text-sm"><b className="font-medium">Trade account: {t.company}.</b> Every price you see while signed in is your trade price ({t.discount}% off MRP).</p>
          ) : t?.status === "pending" ? (
            <p className="border border-line bg-sand p-5 mb-12 text-sm">Your trade account application for <b className="font-medium">{t.company}</b> is being checked. We&apos;ll be in touch soon.</p>
          ) : (
            <p className="border border-line bg-sand p-5 mb-12 text-sm">Architect, designer, builder or contractor? <Link href="/trade" className="underline">Apply for trade prices</Link>.</p>
          )}
          <h2 id="lists" className="eyebrow mb-4 scroll-mt-40">Your project lists</h2>
          {lists.length === 0 ? (
            <p className="text-muted mb-12">No saved lists yet. On any product, choose &ldquo;Save to a project list&rdquo;, or save your whole quote list from the <Link href="/cart" className="underline">quote list page</Link>.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line mb-12">
              {lists.map((l) => {
                const items = l.lines.map((x) => ({ ...x, p: shop.byCode.get(x.code) })).filter((x) => x.p && shop.products.includes(x.p));
                return (
                  <li key={l.id} className="py-5 flex flex-col sm:flex-row sm:justify-between gap-4 sm:items-center">
                    <div className="min-w-0 sm:flex-1">
                      <p className="font-display text-2xl">{l.name}</p>
                      <p className="text-sm text-muted mt-1">
                        {((n) => `${n} ${n === 1 ? "piece" : "pieces"}`)(items.reduce((t, x) => t + x.qty, 0))} · updated {new Date(l.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                      <p className="text-sm text-muted mt-1 line-clamp-2">{items.slice(0, 4).map((x) => `${x.p!.brand} ${displayName(x.p!.name)} × ${x.qty}`).join(" · ")}{items.length > 4 ? ` and ${items.length - 4} more` : ""}</p>
                    </div>
                    <div className="flex gap-3 shrink-0">
                      <SendListButton lines={items.map(({ code, qty }) => ({ code, qty }))} />
                      <form action={deleteList}><input type="hidden" name="id" value={l.id} /><button className="btn btn-outline !min-h-10">Delete</button></form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <h2 className="eyebrow mb-4">Your requests</h2>
          {requests.length === 0 ? (
            <p className="text-muted mb-12">No requests yet. Add products to your <Link href="/cart" className="underline">quote list</Link> and send it, or <Link href="/contact" className="underline">contact us</Link> for a product that isn&apos;t listed.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line mb-12">
              {requests.map((r) => (
                <li key={r.id} className="py-5 flex flex-wrap justify-between gap-4">
                  <span>
                    <span className="font-medium">{r.number}</span>
                    <span className="text-muted text-sm ml-3">{new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <span className="block text-sm text-muted mt-1">{r.kind === "quote" ? r.lookingFor : `Contact us: ${r.lookingFor}`}</span>
                  </span>
                  <span className="text-sm">{REQUEST_STATUS[r.status]}{r.kind === "quote" && r.estimate ? ` · ${formatINR(r.estimate)}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          <h2 className="eyebrow mb-4">Your details</h2>
          {profile && PROFILE_MSG[profile] && <p className={`text-sm mb-4 ${profile === "saved" ? "" : "text-sale"}`} role="status">{PROFILE_MSG[profile]}</p>}
          <form action={updateProfile} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] items-end max-w-[720px]">
            <label className="text-sm">Name<input name="name" required defaultValue={user.name.includes("@") ? "" : user.name} className="field mt-1" autoComplete="name" /></label>
            <label className="text-sm">Mobile number<input name="phone" required inputMode="tel" defaultValue={user.phone ?? ""} className="field mt-1" autoComplete="tel" placeholder="10-digit mobile" /></label>
            <button className="btn btn-outline">Save</button>
          </form>
        </>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
