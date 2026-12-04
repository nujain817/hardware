import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadShop } from "@/lib/shop";
import { displayName, FINISH_SWATCH, slugify } from "@/lib/services/catalog";
import { formatINR, priceFor } from "@/lib/services/pricing";
import { stockLabel } from "@/lib/services/stock";
import { ProductImage } from "@/components/product-image";
import { ProductCard } from "@/components/product-card";
import { BuyBox } from "@/components/buy-box";
import { PinCheck } from "@/components/pin-check";

type Props = { params: Promise<{ slug: string }> };

async function find(slug: string) {
  const shop = await loadShop();
  const product = shop.products.find((p) => p.slug === slug);
  return { shop, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await find((await params).slug);
  if (!product) return {};
  return { title: `${displayName(product.name)} (${product.finish})`, description: `${product.brand} ${product.name}, ${product.finish}. MRP ${formatINR(product.mrp)} incl. GST.` };
}

const TONE = { ok: "text-ok", low: "text-bronze", out: "text-sale" } as const;

export default async function ProductPage({ params }: Props) {
  const { shop, product: p } = await find((await params).slug);
  if (!p) notFound();
  const group = shop.groupById.get(p.group)!;
  const price = priceFor(p, shop.settings.discounts);
  const left = shop.stock[p.code] ?? 0;
  const s = stockLabel(left);
  const needs = p.alsoNeeds.map((c) => shop.byCode.get(c)).filter((x) => x && shop.products.includes(x));
  const related = p.series
    ? shop.groups.filter((g) => g.id !== group.id && g.lead.brand === p.brand && g.lead.series === p.series).slice(0, 4)
    : [];

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-8">
      <nav aria-label="Breadcrumb" className="text-xs text-muted mb-8 flex gap-2 flex-wrap">
        <Link href="/">Home</Link> / <Link href={`/c/${slugify(p.menu)}`}>{p.menu}</Link> /{" "}
        <Link href={`/c/${slugify(p.menu)}?sub=${encodeURIComponent(p.subCategory)}`}>{p.subCategory}</Link>
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        <ProductImage product={p} className="aspect-square" />
        <div className="flex flex-col gap-5">
          <p className="eyebrow text-bronze">{p.brand}{p.series ? ` · ${p.series.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}` : ""}</p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight">{displayName(p.name)}</h1>
          <p className="text-sm text-muted">Code {p.code}</p>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-3xl font-normal">{formatINR(price.price)}</span>
            {price.percentOff > 0 && (
              <>
                <s className="text-muted">{formatINR(price.mrp)}</s>
                <span className="bg-sale text-cream text-[11px] tracking-[0.15em] uppercase px-2.5 py-1">{price.percentOff}% off</span>
              </>
            )}
          </div>
          <p className="text-xs text-muted -mt-3">{price.percentOff > 0 ? `MRP ${formatINR(price.mrp)}. ` : "MRP. "}Inclusive of {p.gstPercent}% GST.</p>

          {group.variants.length > 1 && (
            <div>
              <p className="eyebrow mb-3">Finish: <span className="normal-case tracking-normal font-light">{p.finish}</span></p>
              <div className="flex flex-wrap gap-3">
                {group.variants.map((v) => {
                  const out = (shop.stock[v.code] ?? 0) <= 0;
                  return (
                    <Link key={v.code} href={`/p/${v.slug}`} title={`${v.finish}${out ? " (out of stock)" : ""}`} aria-label={v.finish} aria-current={v.code === p.code}
                      className={`w-11 h-11 rounded-full grid place-items-center border ${v.code === p.code ? "border-ink" : "border-transparent"}`}>
                      <span className={`w-8 h-8 rounded-full border border-line ${out ? "opacity-40" : ""}`} style={{ background: FINISH_SWATCH[v.finishFamily] }} />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <p className={`text-sm ${TONE[s.tone]}`}>{s.text}</p>
          <BuyBox code={p.code} max={left} />
          <PinCheck code={p.code} />

          {needs.length > 0 && (
            <div className="border border-line p-5 bg-sand">
              <p className="eyebrow mb-2">Also needs</p>
              <p className="text-sm text-muted mb-3">This trim fits on a concealed valve that is sold separately.</p>
              {needs.map((n) => (
                <Link key={n!.code} href={`/p/${n!.slug}`} className="block text-sm underline underline-offset-4">
                  {displayName(n!.name)} ({n!.code}) · {formatINR(priceFor(n!, shop.settings.discounts).price)}
                </Link>
              ))}
            </div>
          )}

          <dl className="grid grid-cols-[140px_1fr] gap-y-3 text-sm border-t border-line pt-6 mt-2">
            <dt className="text-muted">Brand</dt><dd>{p.brand}</dd>
            {p.series && (<><dt className="text-muted">Series</dt><dd className="capitalize">{p.series.toLowerCase()}</dd></>)}
            <dt className="text-muted">Category</dt><dd>{p.category} · {p.subCategory}</dd>
            <dt className="text-muted">Finish</dt><dd>{p.finish}{p.finishCode ? ` (${p.finishCode})` : ""}</dd>
            <dt className="text-muted">Type</dt><dd>{p.type}</dd>
            {p.tier && (<><dt className="text-muted">Collection</dt><dd>{p.tier}</dd></>)}
            {p.fragile && (<><dt className="text-muted">Handling</dt><dd>Fragile, packed with extra care</dd></>)}
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display text-4xl mb-10">More from this collection</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
            {related.map((g) => (
              <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
