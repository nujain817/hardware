import Link from "next/link";
import { facets, filterGroups, spellingFix, FINISH_SWATCH, prettySub, type Filters, type ProductGroup } from "@/lib/services/catalog";
import { priceFor } from "@/lib/services/pricing";
import { whatsappLink } from "@/lib/store-config";
import type { Shop } from "@/lib/shop";
import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";
import { ProductImage } from "./product-image";
import { Stone } from "./stone";
import { AccentTitle } from "./accent-title";
import { hasPhoto } from "@/lib/photos";

/**
 * Which kinds of piece best stand for each menu in its banner (matched on sub-category or category),
 * so the banner image matches the heading: a shower head for Showers, a drain or valve for
 * Fittings & Drains, and so on. Pages that mix everything (brands, finishes, offers, search)
 * try the signature pieces in the order of HERO_ORDER.
 */
const HERO_KINDS: Record<string, RegExp> = {
  Showers: /^(SH|HS) -|\brain ?head|shower ?head|hand ?shower/i,
  "Basin Faucets": /^1H (Tall )?Lav$|^2H (Deck-Mount|Tall) Lav$/i,
  Sanitaryware: /Countertop Basin|Wall Mounted WC|Undercounter Basin/i,
  Kitchen: /Kitchen Faucet|Kitchen Mixer|Kitchen Sink/i,
  "Fittings & Drains": /Grid Drain|Floor Drain|Angle Valve|Health Faucet|Bottle Trap|Linear Drain/i,
  "Bath Tubs, Vanities & Accessories": /Bath Tub|Towel Bar|Towel Ring|Vanity|Robe Hook/i,
  "Tiles & Surfaces": /Tile|Slab/i,
  "Spares & Utilities": /.*/,
};
const HERO_ORDER = ["Basin Faucets", "Showers", "Kitchen", "Sanitaryware"];

function heroPiece(scoped: ProductGroup[], shop: Shop, menu?: string, finish?: string): Product | undefined {
  // One piece per product family; on a finish page, the variant in that finish.
  const pieces = scoped
    .map((g) => {
      if (!finish) return g.lead;
      const vs = g.variants.filter((v) => v.finishFamily === finish);
      return vs.find((v) => (shop.stock[v.code] ?? 0) > 0) ?? vs[0];
    })
    .filter((p): p is Product => !!p);
  const tries = menu && HERO_KINDS[menu] ? [HERO_KINDS[menu]] : HERO_ORDER.map((m) => HERO_KINDS[m]);
  // Best first: has a brand photo, is in stock, is gold (white for ceramics), then the priciest.
  const rank = (p: Product) =>
    (hasPhoto(p.code) ? 8 : 0) + ((shop.stock[p.code] ?? 0) > 0 ? 4 : 0) + (p.finishFamily === (p.menu === "Sanitaryware" ? "White" : "Gold") ? 2 : 0);
  const best = (ps: Product[]) => [...ps].sort((a, b) => rank(b) - rank(a) || shop.priceOf(b) - shop.priceOf(a))[0];
  for (const re of tries) {
    const match = pieces.filter((p) => re.test(p.subCategory) || re.test(p.category) || (!!menu && re.test(p.name)));
    if (match.length) return best(match);
  }
  return best(pieces);
}

export const MENU_INTRO: Record<string, string> = {
  Showers: "Rain heads, hand showers and thermostatic valves, made to turn a daily ritual into a quiet luxury.",
  "Basin Faucets": "Single-lever, two-handle and wall-mounted basin mixers in metals chosen to last a lifetime.",
  Sanitaryware: "Wall-hung and floor-standing WCs, basins and seats in fine ceramic from Duravit, Kohler and more.",
  Kitchen: "Pull-down faucets and sinks that bring the same finish from the bath into the kitchen.",
  "Fittings & Drains": "The pieces behind the wall and under the floor, from concealed valves to linear drains.",
  "Bath Tubs, Vanities & Accessories": "Freestanding tubs, vanities, mirrors and the accessories that finish a room.",
  "Tiles & Surfaces": "Surfaces to set the stage for every fixture.",
  "Spares & Utilities": "Spares, water tanks, heat pumps and the essentials that keep a home running.",
};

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
  banner,
  sp,
  scope,
  pool,
  featureFinish,
}: {
  shop: Shop;
  title: string;
  intro?: string;
  base: string;
  /** Extra content inside the banner, e.g. the search box. */
  banner?: React.ReactNode;
  sp: SearchParams;
  /** Fixed filters from the page itself (e.g. the menu group). */
  scope: Filters;
  pool?: ProductGroup[];
  /** On a finish page, the finish family the banner piece must be shown in. */
  featureFinish?: string;
}) {
  const f = { ...parseFilters(sp), ...scope };
  const scoped = filterGroups(pool ?? shop.groups, { ...scope, q: f.q }, shop.stock, shop.priceOf);
  const fc = facets(scoped);
  const results = filterGroups(pool ?? shop.groups, f, shop.stock, shop.priceOf);
  const fixed = spellingFix(f.q, pool ?? shop.groups);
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

  // Banner piece: one that matches the heading (see HERO_KINDS).
  // A search shows a piece from the menu most of its results come from ("shower" shows a shower).
  // Pieces whose kind is the search word come first ("drain" shows a drain, not a mixer sold with one).
  const words = (f.q ?? "").toLowerCase().split(/\W+/).filter((w) => w.length >= 3);
  const kindHits = words.length ? scoped.filter((g) => words.some((w) => `${g.lead.subCategory} ${g.lead.category}`.toLowerCase().includes(w))) : [];
  const heroPool = kindHits.length ? kindHits : scoped;
  const menuCount = new Map<string, number>();
  for (const g of heroPool) menuCount.set(g.lead.menu, (menuCount.get(g.lead.menu) ?? 0) + 1);
  const topMenu = f.q ? [...menuCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined;
  const feature = heroPiece(heroPool, shop, scope.menu ?? topMenu, featureFinish);
  const brands = new Set(scoped.map((g) => g.lead.brand)).size;
  const finishes = new Set(scoped.flatMap((g) => g.variants.map((v) => v.finish))).size;

  return (
    <>
    <section className="relative bg-ink text-cream overflow-hidden">
      <Stone glowX={0.78} />
      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-14 md:py-20 grid md:grid-cols-[1fr_340px] lg:grid-cols-[1fr_420px] gap-10 items-center">
        <div>
          <p className="rise eyebrow !text-[11px] text-gold mb-6 flex items-center gap-4">
            <span className="w-10 h-px bg-gold" aria-hidden="true" />
            <Link href="/" className="link-line text-gold hover:text-cream">Home</Link> <span className="text-taupe">/</span> <span className="text-[#bdb4a6]">{title}</span>
          </p>
          <h1 className="rise rise-2 font-display font-normal text-[46px] md:text-[84px] leading-[0.98]"><AccentTitle text={title} /></h1>
          {(intro ?? MENU_INTRO[title]) && <p className="rise rise-3 text-[#e6e0d5] mt-6 max-w-[560px] text-lg leading-relaxed">{intro ?? MENU_INTRO[title]}</p>}
          {banner && <div className="rise rise-3 mt-8">{banner}</div>}
          <dl className="rise rise-4 flex flex-wrap gap-x-10 gap-y-4 mt-10">
            {[
              [scoped.length.toLocaleString("en-IN"), "pieces"],
              [String(finishes), finishes === 1 ? "finish" : "finishes"],
              [String(brands), brands === 1 ? "brand" : "brands"],
            ].map(([n, t]) => (
              <div key={t} className="flex items-baseline gap-2.5">
                <dd className="font-display text-4xl text-gold">{n}</dd>
                <dt className="eyebrow !text-[10px] text-[#bdb4a6]">{t}</dt>
              </div>
            ))}
          </dl>
        </div>
        {feature && (
          <Link href={`/p/${feature.slug}`} className="group hidden md:block relative text-cream hover:text-cream">
            <ProductImage product={feature} tone="clear" cutout className="aspect-square" />
            <span className="absolute left-0 right-0 bottom-2 text-center">
              <span className="eyebrow !text-[10px] text-gold">{feature.brand} · Featured</span>
            </span>
          </Link>
        )}
      </div>
    </section>
    <div className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-4">
      {!scope.sub && fc.sub.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto sm:flex-wrap -mx-4 px-4 sm:mx-0 sm:px-0 mt-8 pb-2 [scrollbar-width:none] [&>a]:shrink-0">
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
          {fixed && results.length > 0 && (
            <p className="text-sm mb-6 -mt-4" role="status">Showing results for <span className="font-medium">{fixed}</span>.</p>
          )}
          {shown.length === 0 ? (
            <p className="text-muted py-16">
              {f.q ? <>No products match &ldquo;{f.q}&rdquo;{Object.keys(sp).length > 1 ? " with these filters" : ""}. Try a shorter word, a product code, or </> : <>Nothing matches these filters. <Link href={base} className="underline">Clear filters</Link>, or{" "}</>}
              <Link href={`/enquiry${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}`} className="underline text-bronze">ask us to find it for you</Link>.
              {f.q && <> You can also <a href={whatsappLink(`Hello, I'm looking for: ${f.q}`)} target="_blank" rel="noreferrer" className="underline">ask on WhatsApp</a>.</>}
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
      <section className="mt-24 border border-line bg-sand px-8 py-12 md:px-14 md:py-14 flex flex-wrap items-center justify-between gap-8">
        <div className="max-w-[620px]">
          <p className="eyebrow text-bronze mb-4">Product enquiry</p>
          <p className="font-display text-[34px] md:text-[42px] leading-[1.1]">Can&apos;t find what you&apos;re looking for?</p>
          <p className="text-muted mt-3 leading-relaxed">Many pieces not listed here can be ordered from our brands&apos; full ranges. Tell us the piece and we&apos;ll come back with price and availability.</p>
        </div>
        <Link href={`/enquiry${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}`} className="btn">Send an enquiry</Link>
      </section>
    </div>
    </>
  );
}

/** Groups with any active discount, for the Offers page. */
export function discounted(shop: Shop): ProductGroup[] {
  return shop.groups.filter((g) => priceFor(g.lead, shop.settings.discounts).percentOff > 0);
}
