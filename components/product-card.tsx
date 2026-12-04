import Link from "next/link";
import type { ProductGroup } from "@/lib/services/catalog";
import { displayName, FINISH_SWATCH } from "@/lib/services/catalog";
import { formatINR, priceFor } from "@/lib/services/pricing";
import { stockLabel } from "@/lib/services/stock";
import type { DiscountRule, StockMap } from "@/lib/types";
import { ProductImage } from "./product-image";

const TONE = { ok: "text-ok", low: "text-bronze", out: "text-sale" } as const;

export function ProductCard({ group, stock, discounts }: { group: ProductGroup; stock: StockMap; discounts: DiscountRule[] }) {
  const p = group.lead;
  const price = priceFor(p, discounts);
  const s = stockLabel(stock[p.code] ?? 0);
  const families = [...new Set(group.variants.map((v) => v.finishFamily))].filter((f) => f !== "Not applicable");
  return (
    <Link href={`/p/${p.slug}`} className="group flex flex-col gap-2.5 hover:text-ink">
      <div className="relative">
        <ProductImage product={p} className="aspect-square" />
        {price.percentOff > 0 && (
          <span className="absolute top-3 left-3 bg-sale text-cream text-[11px] tracking-[0.15em] uppercase px-2.5 py-1">
            {price.percentOff}% off
          </span>
        )}
      </div>
      <span className="eyebrow !text-[11px] text-bronze mt-2">{p.brand}</span>
      <span className="font-display text-xl leading-snug group-hover:text-bronze">{displayName(p.name)}</span>
      <span className="text-[13px] text-muted flex items-center gap-2">
        {families.slice(0, 5).map((f) => (
          <span key={f} title={f} className="inline-block w-3.5 h-3.5 rounded-full border border-line" style={{ background: FINISH_SWATCH[f] }} />
        ))}
        {group.variants.length > 1 ? `${group.variants.length} finishes` : p.finish}
      </span>
      <div className="flex justify-between items-baseline gap-2 border-t border-line pt-3 mt-1">
        <span className="font-medium">
          {formatINR(price.price)}
          {price.percentOff > 0 && <s className="ml-2 text-muted text-sm font-light">{formatINR(price.mrp)}</s>}
        </span>
        <span className={`text-xs ${TONE[s.tone]}`}>{s.text}</span>
      </div>
    </Link>
  );
}
