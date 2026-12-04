import Link from "next/link";
import { facets, filterGroups, FINISH_SWATCH, prettySub, type Filters, type ProductGroup } from "@/lib/services/catalog";
import { priceFor } from "@/lib/services/pricing";
import type { Shop } from "@/lib/shop";
import { ProductCard } from "./product-card";

export type SearchParams = Record<string, string | string[] | undefined>;

const list = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);
const one = (v: string | string[] | undefined) => list(v)[0];
const PAGE_SIZE = 48;

const PRICE_BANDS: [string, number | undefined, number | undefined][] = [
  ["Under ₹5,000", undefined, 5000],
  ["₹5,000 – ₹20,000", 5000, 20000],
  ["₹20,000 – ₹50,000", 20000, 50000],
  ["Over ₹50,000", 50000, undefined],
];

export function parseFilters(sp: SearchParams): Filters {
  const n = (v?: string) => (v && Number.isFinite(Number(v)) ? Number(v) : undefined);
  return {
    q: one(sp.q),
    sub: one(sp.sub),
    brand: list(sp.brand),
    finish: list(sp.finish),
    tier: list(sp.tier),
    min: n(one(sp.min)),
    max: n(one(sp.max)),
    inStock: one(sp.inStock) === "1",
    sort: one(sp.sort) as Filters["sort"],
  };
}

/** Builds a URL with one search param changed. */
function href(base: string, sp: SearchParams, key: string, value: string | null, multi = false): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) for (const x of list(v)) if (k !== "page") u.append(k, x);
  if (multi && value != null) {
    const cur = u.getAll(key);
    u.delete(key);
    for (const x of cur.includes(value) ? cur.filter((c) => c !== value) : [...cur, value]) u.append(key, x);
  } else {
    u.delete(key);
    if (value != null) u.set(key, value);
  }
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}

export function Listing({
  shop,
  title,
  intro,
  base,
  sp,
  scope,
  pool,
}: {
  shop: Shop;
  title: string;
  intro?: string;
  base: string;
  sp: SearchParams;
  /** Fixed filters from the page itself (e.g. the menu group). */
  scope: Filters;
  pool?: ProductGroup[];
}) {
  const f = { ...parseFilters(sp), ...scope };
  const scoped = filterGroups(pool ?? shop.groups, { ...scope, q: f.q }, shop.stock, shop.priceOf);
  const fc = facets(scoped);
  const results = filterGroups(pool ?? shop.groups, f, shop.stock, shop.priceOf);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const shown = results.slice(0, page * PAGE_SIZE);
  const chosen = (k: string, v: string) => list(sp[k]).includes(v);

  const Chip = ({ k, v, label, multi = true }: { k: string; v: string; label?: string; multi?: boolean }) => (
    <Link
      href={href(base, sp, k, multi ? v : chosen(k, v) ? null : v, multi)}
      aria-pressed={chosen(k, v)}
      className={`block py-1.5 text-sm ${chosen(k, v) ? "text-bronze font-medium" : "text-ink"}`}
    >
      {chosen(k, v) ? "✓ " : ""}
      {label ?? v}
    </Link>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-12">
      <div className="border-b border-line pb-10">
        <p className="eyebrow !text-[11px] text-bronze mb-5">
          <Link href="/" className="link-line">Home</Link> <span className="mx-2 text-line">/</span> {title}
        </p>
        <h1 className="font-display font-normal text-[48px] md:text-[80px] leading-none">{title}</h1>
        {intro && <p className="text-muted mt-5 max-w-[640px] leading-relaxed">{intro}</p>}
      </div>
      {!scope.sub && fc.sub.length > 1 && (
        <div className="flex gap-2.5 flex-wrap mt-8">
          {fc.sub.slice(0, 14).map((s) => (
            <Link
              key={s.value}
              href={href(base, sp, "sub", chosen("sub", s.value) ? null : s.value)}
              className={`rounded-full border px-4 py-2 text-[13px] transition-colors ${chosen("sub", s.value) ? "border-ink bg-ink text-cream hover:text-cream" : "border-line bg-white/50 hover:border-ink hover:text-ink"}`}
            >
              {prettySub(s.value)}
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-10 mt-10">
        <aside className="flex-[1_1_220px] max-w-[260px] [&>details]:border-b [&>details]:border-line [&>details]:pb-6 space-y-6">
          <details open className="group">
            <summary className="eyebrow cursor-pointer list-none flex justify-between items-center after:content-['+'] after:font-light after:text-base after:text-muted group-open:after:content-['−']">Finish</summary>
            <div className="mt-3 space-y-1">
              {fc.finish.map((x) => (
                <Link key={x.value} href={href(base, sp, "finish", x.value, true)} aria-pressed={chosen("finish", x.value)} className={`flex items-center gap-2.5 py-1 text-sm ${chosen("finish", x.value) ? "text-bronze font-medium" : ""}`}>
                  <span className="w-4 h-4 rounded-full border border-line" style={{ background: FINISH_SWATCH[x.value] }} />
                  {x.value} <span className="text-muted">({x.count})</span>
                </Link>
              ))}
            </div>
          </details>
          <details open className="group">
            <summary className="eyebrow cursor-pointer list-none flex justify-between items-center after:content-['+'] after:font-light after:text-base after:text-muted group-open:after:content-['−']">Brand</summary>
            <div className="mt-3">
              {fc.brand.map((x) => (
                <Chip key={x.value} k="brand" v={x.value} label={`${x.value} (${x.count})`} />
              ))}
            </div>
          </details>
          <details open className="group">
            <summary className="eyebrow cursor-pointer list-none flex justify-between items-center after:content-['+'] after:font-light after:text-base after:text-muted group-open:after:content-['−']">Price</summary>
            <div className="mt-3">
              {PRICE_BANDS.map(([label, min, max]) => {
                const active = f.min === min && f.max === max;
                const u = new URLSearchParams();
                for (const [k, v] of Object.entries(sp)) for (const x of list(v)) if (!["min", "max", "page"].includes(k)) u.append(k, x);
                if (!active) {
                  if (min != null) u.set("min", String(min));
                  if (max != null) u.set("max", String(max));
                }
                return (
                  <Link key={label} href={`${base}?${u}`} className={`block py-1.5 text-sm ${active ? "text-bronze font-medium" : ""}`}>
                    {active ? "✓ " : ""}
                    {label}
                  </Link>
                );
              })}
            </div>
          </details>
          {fc.tier.length > 0 && (
            <details open className="group">
              <summary className="eyebrow cursor-pointer list-none flex justify-between items-center after:content-['+'] after:font-light after:text-base after:text-muted group-open:after:content-['−']">Collection</summary>
              <div className="mt-3">
                {fc.tier.map((x) => (
                  <Chip key={x.value} k="tier" v={x.value} label={`${x.value} (${x.count})`} />
                ))}
              </div>
            </details>
          )}
          <div>
            <Chip k="inStock" v="1" label="In stock only" multi={false} />
          </div>
        </aside>

        <section className="flex-[999_1_560px] min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-8 text-sm">
            <span className="eyebrow !text-[11px] text-muted">{results.length.toLocaleString("en-IN")} pieces</span>
            <span className="flex flex-wrap gap-5 text-[13px]">
              {[
                ["featured", "Featured"],
                ["price-asc", "Price: low to high"],
                ["price-desc", "Price: high to low"],
                ["newest", "Newest"],
              ].map(([v, label]) => (
                <Link key={v} href={href(base, sp, "sort", v)} className={`link-line ${(f.sort ?? "featured") === v ? "text-bronze font-medium !bg-[length:100%_1px]" : "text-muted"}`}>
                  {label}
                </Link>
              ))}
            </span>
          </div>
          {shown.length === 0 ? (
            <p className="text-muted py-16">
              Nothing matches these filters. <Link href={base} className="underline">Clear filters</Link>
            </p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-14">
              {shown.map((g) => (
                <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
              ))}
            </div>
          )}
          {shown.length < results.length && (
            <div className="text-center mt-14">
              <Link href={href(base, sp, "page", String(page + 1))} scroll={false} className="btn btn-outline">
                Show more ({results.length - shown.length} left)
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Groups with any active discount, for the Offers page. */
export function discounted(shop: Shop): ProductGroup[] {
  return shop.groups.filter((g) => priceFor(g.lead, shop.settings.discounts).percentOff > 0);
}
