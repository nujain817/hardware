import Link from "next/link";
import { requireAdmin } from "@/lib/admin-guard";
import { isLive } from "@/lib/data";
import { Logo } from "@/components/logo";
import { QUOTE_MODE } from "@/lib/store-config";

export const metadata = { title: "Admin", robots: { index: false } };

const NAV = [
  ...(QUOTE_MODE ? [] : [["/admin", "Orders"]]),
  ["/admin/enquiries", QUOTE_MODE ? "Leads" : "Enquiries"],
  ["/admin/trade", "Trade accounts"],
  ["/admin/import", "Daily Excel upload"],
  ["/admin/discounts", "Discounts"],
  // Quote mode: delivery is priced in each quote, so the delivery-fee rules aren't used.
  ...(QUOTE_MODE ? [] : [["/admin/delivery", "Delivery fees"]]),
  ["/admin/categories", "Categories"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 bg-ink text-cream px-6 py-5 rounded-sm">
        <div className="flex items-center gap-6">
          <Logo tone="cream" size="sm" tagline={false} />
          <h1 className="eyebrow !text-[12px] text-gold">Store admin</h1>
        </div>
        {!isLive && <p className="text-xs text-[#cfc9bf]">Preview mode: changes reset when the preview restarts.</p>}
      </div>
      <nav aria-label="Admin" className="flex flex-wrap gap-2.5 eyebrow !text-[11px] border-b border-line pb-5 mb-10">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full border border-line px-4 py-2 hover:border-ink hover:text-ink">{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
