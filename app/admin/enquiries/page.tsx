import { requireAdmin } from "@/lib/admin-guard";
import Link from "next/link";
import { repo } from "@/lib/data/exports";
import { ENQUIRY_STATUSES } from "@/lib/services/enquiry";
import { whatsappLink } from "@/lib/store-config";
import { updateEnquiry } from "../actions";

const LABEL = { new: "New", contacted: "Contacted", closed: "Closed" } as const;

type Props = { searchParams: Promise<{ status?: string }> };

export default async function AdminEnquiries({ searchParams }: Props) {
  await requireAdmin();
  const { status = "new" } = await searchParams;
  const all = await repo.listEnquiries();
  const shown = status === "all" ? all : all.filter((e) => e.status === status);
  return (
    <div>
      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        {[...ENQUIRY_STATUSES, "all" as const].map((s) => (
          <Link key={s} href={`/admin/enquiries?status=${s}`} className={status === s ? "font-medium text-bronze" : ""}>
            {s === "all" ? "All" : LABEL[s]} ({s === "all" ? all.length : all.filter((e) => e.status === s).length})
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted mb-8">Customers who couldn&apos;t find a product, and &ldquo;Notify me&rdquo; requests for out-of-stock products. Reply by phone or WhatsApp, then mark each one contacted or closed. Notify me requests are emailed automatically when a daily Excel upload brings the product back in stock.</p>
      {shown.length === 0 ? (
        <p className="text-muted">No enquiries here.</p>
      ) : (
        <ul className="space-y-5">
          {shown.map((e) => {
            const phone = e.phone.replace(/\D/g, "").replace(/^(?!91)(\d{10})$/, "91$1");
            return (
              <li key={e.id} className="border border-line bg-white p-6 grid gap-6 md:grid-cols-[1fr_300px]">
                <div>
                  <p className="text-xs text-muted mb-2">
                    {e.number} · {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    {e.source && <> · from {e.source}</>}
                    {e.kind === "notify" && <> · <span className="text-bronze">Notify me request{e.notifiedAt ? ", emailed when back" : ", waiting for stock"}</span></>}
                  </p>
                  <p className="font-display text-2xl leading-snug">{e.lookingFor}</p>
                  <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-sm mt-4">
                    {e.brand && (<><dt className="text-muted">Brand</dt><dd>{e.brand}</dd></>)}
                    {e.quantity && (<><dt className="text-muted">Quantity</dt><dd>{e.quantity}</dd></>)}
                    {e.details && (<><dt className="text-muted">Details</dt><dd className="whitespace-pre-line">{e.details}</dd></>)}
                    <dt className="text-muted">Customer</dt><dd>{e.name}{e.city ? `, ${e.city}` : ""}</dd>
                    <dt className="text-muted">Contact</dt>
                    <dd className="flex flex-wrap gap-x-4 gap-y-1">
                      <a href={`tel:${e.phone}`} className="underline">{e.phone}</a>
                      <a href={whatsappLink(`Hello ${e.name}, about your enquiry for "${e.lookingFor}":`, phone)} target="_blank" rel="noopener" className="underline text-[#1f6f4a]">WhatsApp</a>
                      {e.email && <a href={`mailto:${e.email}`} className="underline">{e.email}</a>}
                    </dd>
                  </dl>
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
