import { requireAdmin } from "@/lib/admin-guard";
import Link from "next/link";
import { repo } from "@/lib/data/exports";
import { ENQUIRY_STATUSES } from "@/lib/services/enquiry";
import { whatsappLink } from "@/lib/store-config";
import { formatINR } from "@/lib/services/pricing";
import { updateEnquiry } from "../actions";
import { leadPhotoUrl } from "@/lib/adapters/lead-photos";

const LABEL = { new: "New", contacted: "Contacted", closed: "Closed" } as const;

type Props = { searchParams: Promise<{ status?: string; type?: string }> };

const TYPES = [["all", "All types"], ["quote", "Quote requests"], ["enquiry", "Contact us"], ["trade", "Trade applications"], ["notify", "Notify me"]] as const;
const kindOf = (e: { kind?: string }) => e.kind ?? "enquiry";

export default async function AdminEnquiries({ searchParams }: Props) {
  await requireAdmin();
  const { status = "new", type = "all" } = await searchParams;
  const everything = await repo.listEnquiries();
  const all = type === "all" ? everything : everything.filter((e) => kindOf(e) === type);
  const shown = status === "all" ? all : all.filter((e) => e.status === status);
  const photos = new Map(await Promise.all(shown.filter((e) => e.photo).map(async (e) => [e.id, await leadPhotoUrl(e.photo!)] as const)));
  const q = (k: string, v: string) => `/admin/enquiries?${new URLSearchParams({ status, type, [k]: v })}`;
  return (
    <div>
      <div className="flex flex-wrap gap-4 mb-3 text-sm">
        {TYPES.filter(([t]) => t !== "notify" || everything.some((e) => e.kind === "notify")).map(([t, label]) => (
          <Link key={t} href={q("type", t)} className={type === t ? "font-medium text-bronze" : ""}>
            {label} ({t === "all" ? everything.length : everything.filter((e) => kindOf(e) === t).length})
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        {[...ENQUIRY_STATUSES, "all" as const].map((s) => (
          <Link key={s} href={q("status", s)} className={status === s ? "font-medium text-bronze" : ""}>
            {s === "all" ? "All" : LABEL[s]} ({s === "all" ? all.length : all.filter((e) => e.status === s).length})
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted mb-8">Every lead from the website: quote requests sent from the quote list, and Contact us requests for products that aren&apos;t listed. Reply by phone or WhatsApp, then mark each one contacted or closed.</p>
      {shown.length === 0 ? (
        <p className="text-muted">No leads here.</p>
      ) : (
        <ul className="space-y-5">
          {shown.map((e) => {
            const phone = e.phone.replace(/\D/g, "").replace(/^(?!91)(\d{10})$/, "91$1");
            return (
              <li key={e.id} className="border border-line bg-white p-6 grid gap-6 md:grid-cols-[1fr_300px]">
                <div>
                  <p className="text-xs text-muted mb-2">
                    <b className="text-ink font-medium">{e.kind === "quote" ? "Quote request" : e.kind === "notify" ? "Notify me" : e.kind === "trade" ? "Trade application" : "Contact us"}</b> · {e.number} · {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    {e.source && <> · from {e.source}</>}
                    {e.kind === "notify" && <> · <span className="text-bronze">Notify me request{e.notifiedAt ? ", emailed when back" : ", waiting for stock"}</span></>}
                  </p>
                  <p className="font-display text-2xl leading-snug">{e.lookingFor}</p>
                  {e.trade && <p className="text-sm text-bronze mt-1">Trade account: {e.trade.company}, {e.trade.discount}% off MRP (prices below already include it)</p>}
                  {e.kind === "trade" && <p className="text-sm mt-1"><Link href="/admin/trade" className="underline">Approve or turn down in Trade accounts</Link></p>}
                  <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-sm mt-4">
                    {e.brand && (<><dt className="text-muted">Brand</dt><dd>{e.brand}</dd></>)}
                    {e.quantity && !e.items && (<><dt className="text-muted">Quantity</dt><dd>{e.quantity}</dd></>)}
                    {e.pin && (<><dt className="text-muted">Delivery PIN</dt><dd>{e.pin}</dd></>)}
                    {e.contactBy && (<><dt className="text-muted">Reply by</dt><dd>{{ call: "Phone call", whatsapp: "WhatsApp", email: "Email" }[e.contactBy]}</dd></>)}
                    {e.details && (<><dt className="text-muted">Details</dt><dd className="whitespace-pre-line break-words">{e.details}</dd></>)}
                    {e.photo && (
                      <><dt className="text-muted">Photo</dt><dd>{photos.get(e.id) ? <a href={photos.get(e.id)!} target="_blank" rel="noopener"><img src={photos.get(e.id)!} alt={`Photo sent with ${e.number}`} className="max-h-40 border border-line" /></a> : "Attached, but it couldn't be loaded"}</dd></>
                    )}
                    <dt className="text-muted">Customer</dt><dd>{e.name}{e.city ? `, ${e.city}` : ""}{e.account ? <span className="text-muted"> · signed in as {e.account}</span> : null}</dd>
                    <dt className="text-muted">Contact</dt>
                    <dd className="flex flex-wrap gap-x-4 gap-y-1">
                      <a href={`tel:${e.phone}`} className="underline">{e.phone}</a>
                      <a href={whatsappLink(e.kind === "quote" ? `Hello ${e.name}, thank you for your quote request ${e.number}. ` : `Hello ${e.name}, about your enquiry for "${e.lookingFor}":`, phone)} target="_blank" rel="noopener" className="underline text-[#1f6f4a]">WhatsApp</a>
                      {e.email && <a href={`mailto:${e.email}`} className="underline">{e.email}</a>}
                    </dd>
                  </dl>
                  {e.items && e.items.length > 0 && (
                    <table className="w-full text-sm mt-5 border-t border-line">
                      <thead className="text-left text-muted"><tr><th className="py-2 font-normal">Product</th><th className="font-normal text-center">Qty</th><th className="font-normal text-right">At website price</th></tr></thead>
                      <tbody className="divide-y divide-line">
                        {e.items.map((i) => (
                          <tr key={i.code}>
                            <td className="py-2">{i.brand} {i.name}<br /><span className="text-muted">{i.finish} · {i.code}{i.inStock ? " · in stock" : " · to order in"}</span></td>
                            <td className="text-center">{i.qty}</td>
                            <td className="text-right">{formatINR(i.price * i.qty)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-line font-medium"><tr><td className="pt-2" colSpan={2}>Total incl. GST, before delivery</td><td className="pt-2 text-right">{formatINR(e.estimate ?? 0)}</td></tr></tfoot>
                    </table>
                  )}
                </div>
                <form action={updateEnquiry} className="flex flex-col gap-3 text-sm">
                  <input type="hidden" name="id" value={e.id} />
                  <label>Status
                    <select name="status" defaultValue={e.status} className="field mt-1 !min-h-10 !py-1.5">
                      {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                    </select>
                  </label>
                  <label>Private note
                    <textarea name="note" defaultValue={e.note} rows={3} className="field mt-1 !min-h-[80px]" placeholder="e.g. Quoted ₹42,000, 2 weeks" />
                  </label>
                  <button className="btn btn-outline !min-h-10">Save</button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
