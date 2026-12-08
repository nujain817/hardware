import Link from "next/link";
import { requireAdmin } from "@/lib/admin-guard";
import { repo } from "@/lib/data/exports";
import { ACCOUNTS_MISSING } from "@/lib/data/repo";
import { DEFAULT_TRADE_DISCOUNT } from "@/lib/trade";
import { whatsappLink } from "@/lib/store-config";
import type { Account, TradeStatus } from "@/lib/types";
import { decideTrade } from "../actions";

const LABEL: Record<TradeStatus, string> = { pending: "Waiting for you", approved: "Approved", rejected: "Turned down" };
type Props = { searchParams: Promise<{ status?: string }> };

export default async function AdminTrade({ searchParams }: Props) {
  await requireAdmin();
  const { status = "pending" } = await searchParams;
  let all: Account[] = [];
  let missing = false;
  try {
    all = await repo.listTradeAccounts();
  } catch (err) {
    missing = err instanceof Error && err.message === ACCOUNTS_MISSING;
    if (!missing) throw err;
  }
  if (missing)
    return (
      <div className="border border-line bg-white p-6 text-sm max-w-[720px]">
        <p className="font-medium mb-2">One step to switch on trade accounts and saved lists</p>
        <p className="text-muted">In Supabase, open SQL Editor, paste the contents of <code>supabase/accounts.sql</code> from the project and press Run. Then reload this page.</p>
      </div>
    );
  const shown = status === "all" ? all : all.filter((a) => a.trade!.status === status);
  return (
    <div>
      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        {(["pending", "approved", "rejected", "all"] as const).map((s) => (
          <Link key={s} href={`/admin/trade?status=${s}`} className={status === s ? "font-medium text-bronze" : ""}>
            {s === "all" ? "All" : LABEL[s]} ({s === "all" ? all.length : all.filter((a) => a.trade!.status === s).length})
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted mb-8 max-w-[820px]">Architects, designers, builders and contractors who asked for trade prices. Approve them with a discount: when they are signed in, every price on the site shows that much off MRP (or the shop&apos;s own offer, if it is lower), and their quote requests are marked as trade.</p>
      {shown.length === 0 ? (
        <p className="text-muted">No trade accounts here.</p>
      ) : (
        <ul className="space-y-5">
          {shown.map((a) => {
            const t = a.trade!;
            const phone = a.phone.replace(/\D/g, "").replace(/^(?!91)(\d{10})$/, "91$1");
            return (
              <li key={a.email} className="border border-line bg-white p-6 grid gap-6 md:grid-cols-[1fr_300px]">
                <div>
                  <p className="text-xs text-muted mb-2">
                    <b className="text-ink font-medium">{LABEL[t.status]}</b> · applied {new Date(t.appliedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    {t.status === "approved" && <> · {t.discount}% off MRP</>}
                  </p>
                  <p className="font-display text-2xl leading-snug">{t.company}</p>
                  <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-sm mt-4">
                    <dt className="text-muted">Profession</dt><dd>{t.profession}</dd>
                    <dt className="text-muted">Name</dt><dd>{a.name}, {t.city}</dd>
                    <dt className="text-muted">Contact</dt>
                    <dd className="flex flex-wrap gap-x-4 gap-y-1">
                      <a href={`tel:${a.phone}`} className="underline">{a.phone}</a>
                      <a href={whatsappLink(`Hello ${a.name}, about your trade account with us:`, phone)} target="_blank" rel="noopener" className="underline text-[#1f6f4a]">WhatsApp</a>
                      <a href={`mailto:${a.email}`} className="underline">{a.email}</a>
                    </dd>
                    {t.gstin && (<><dt className="text-muted">GSTIN</dt><dd>{t.gstin}</dd></>)}
                    {t.website && (<><dt className="text-muted">Website</dt><dd className="break-all">{t.website}</dd></>)}
                  </dl>
                </div>
                <form action={decideTrade} className="flex flex-col gap-3 text-sm">
                  <input type="hidden" name="email" value={a.email} />
                  <label>Trade discount (% off MRP)
                    <input name="discount" type="number" min={0} max={90} step={0.5} defaultValue={t.discount || DEFAULT_TRADE_DISCOUNT} className="field mt-1 !min-h-10 !py-1.5" />
                  </label>
                  <button name="status" value="approved" className="btn !min-h-10">{t.status === "approved" ? "Save discount" : "Approve"}</button>
                  {t.status !== "rejected" && <button name="status" value="rejected" className="btn btn-outline !min-h-10">{t.status === "approved" ? "Remove trade prices" : "Turn down"}</button>}
                  {t.status === "rejected" && <button name="status" value="pending" className="btn btn-outline !min-h-10">Move back to waiting</button>}
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
