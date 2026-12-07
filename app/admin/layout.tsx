import Link from "next/link";
import { requireAdmin } from "@/lib/admin-guard";
import { isLive } from "@/lib/data";
import { QUOTE_MODE } from "@/lib/store-config";

export const metadata = { title: "Admin", robots: { index: false } };

const NAV = [
  ...(QUOTE_MODE ? [] : [["/admin", "Orders"]]),
  ["/admin/enquiries", QUOTE_MODE ? "Leads" : "Enquiries"],
  ["/admin/import", "Daily Excel upload"],
  ["/admin/discounts", "Discounts"],
  ["/admin/delivery", "Delivery fees"],
  ["/admin/categories", "Categories"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
        <h1 className="font-display text-4xl">Store admin</h1>
        {!isLive && <p className="text-xs text-muted">Preview mode: changes reset when the preview restarts.</p>}
      </div>
      <nav aria-label="Admin" className="flex flex-wrap gap-6 eyebrow !text-[11px] border-b border-line pb-4 mb-10">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
