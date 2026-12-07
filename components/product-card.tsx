import Link from "next/link";
import type { ProductGroup } from "@/lib/services/catalog";
import { displayName, FINISH_SWATCH } from "@/lib/services/catalog";
import { formatINR, priceFor } from "@/lib/services/pricing";
import { stockLabel } from "@/lib/services/stock";
import { QUOTE_MODE } from "@/lib/store-config";
import type { DiscountRule, StockMap } from "@/lib/types";
import { ProductImage } from "./product-image";

const TONE = { ok: "text-ok", low: "text-bronze", out: "text-sale" } as const;

export function ProductCard({ group, stock, discounts }: { group: ProductGroup; stock: StockMap; discounts: DiscountRule[] }) {
  const p = group.lead;
  const price = priceFor(p, discounts);
  const s = stockLabel(stock[p.code] ?? 0, QUOTE_MODE);
  const families = [...new Set(group.variants.map((v) => v.finishFamily))].filter((f) => f !== "Not applicable");
  return (
    <Link href={`/p/${p.slug}`} className="group flex flex-col hover:text-ink">
      <div className="relative overflow-hidden">
        <ProductImage product={p} className="aspect-[4/5]" />
        <span className="absolute inset-0 ring-1 ring-inset ring-black/[0.04] group-hover:ring-bronze/30 transition" aria-hidden="true" />
        {price.percentOff > 0 && (
          <span className="absolute top-3 left-3 bg-sale text-cream text-[10px] tracking-[0.18em] uppercase px-2.5 py-1">
            {price.percentOff}% off
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 group-focus-visible:translate-y-0 transition-transform duration-500 ease-out bg-ink/90 text-cream text-center eyebrow !text-[10px] py-3.5">
          View the piece
        </span>
      </div>
      <span className="eyebrow !text-[10px] text-bronze mt-5">{p.brand}</span>
      <span className="font-display text-[19px] md:text-[21px] leading-snug mt-2 line-clamp-2 min-h-[2.75em] group-hover:text-bronze transition-colors">{displayName(p.name)}</span>
      <span className="text-[12px] text-muted flex items-center gap-1.5 mt-2.5">
        {families.slice(0, 5).map((f) => (
          <span key={f} title={f} className="inline-block w-3 h-3 rounded-full ring-1 ring-line" style={{ background: FINISH_SWATCH[f] }} />
        ))}
        <span className="ml-1 truncate">{group.variants.length > 1 ? `${group.variants.length} finishes` : p.finish}</span>
      </span>
      <div className="flex justify-between items-baseline gap-2 border-t border-line pt-3.5 mt-4">
        <span className="font-display text-[22px] leading-none">
          {formatINR(price.price)}
          {price.percentOff > 0 && <s className="ml-2 text-muted text-sm font-sans font-light">{formatINR(price.mrp)}</s>}
        </span>
        <span className={`text-[11px] tracking-[0.06em] ${TONE[s.tone]}`}>{s.text}</span>
      </div>
    </Link>
  );
}
