import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { findBySlug, loadShop } from "@/lib/shop";
import { displayName, FINISH_SWATCH, isRealBrand, prettySub, slugify } from "@/lib/services/catalog";
import { absolute, breadcrumbJsonLd, finishWords, pageMeta, productImageUrl, productTitle, productTitleWithFinish } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { BUY_NOTE, QUOTE_MODE, STORE } from "@/lib/store-config";
import type { Product } from "@/lib/types";
import { formatINR, priceFor } from "@/lib/services/pricing";
import { stockLabel } from "@/lib/services/stock";
import { ProductImage } from "@/components/product-image";
import { hasPhoto } from "@/lib/photos";
import { ProductCard } from "@/components/product-card";
import { BuyBox } from "@/components/buy-box";
import { SaveToList } from "@/components/saved-lists";
import { currentAccount } from "@/lib/accounts";
import { PinCheck } from "@/components/pin-check";
import { Stone } from "@/components/stone";

const FINISH_STORY: Record<string, string> = {
  Gold: "A warm, glowing metal that catches the light of a room. Pair it with dark stone or cream marble, and carry it through every fixture for a finished look.",
  Bronze: "Deep and earthy, with a soft brushed sheen. Bronze settles beautifully against wood, slate and warm plaster.",
  "Rose Gold": "Gold softened with a blush of copper. Romantic and modern, it lifts pale stone and white ceramic.",
  Black: "Matte black draws a clean, graphic line. It hides fingerprints well and anchors light, minimal spaces.",
  Nickel: "Polished or brushed nickel has a warmer tone than chrome, quietly elegant in classic and transitional rooms.",
  Chrome: "Bright, mirror-like and easy to care for. The timeless choice that suits every style.",
  "Stainless Steel": "Hard-wearing and corrosion-resistant, with a cool satin finish made for daily use.",
  Brass: "Rich, golden and full of character. Brass deepens beautifully over time.",
  Copper: "A warm, ruddy metal that brings craft and character to kitchen and bath.",
  White: "Glazed ceramic in a clean, bright white that stays fresh for years.",
  "Mixed finish": "Two finishes in one piece, so a fixture can bridge metals in the same room.",
};

type Props = { params: Promise<{ slug: string }> };

async function find(slug: string) {
  const shop = await loadShop();
  const { product, moved } = findBySlug(shop, slug);
  // Old long product URLs move permanently to the short ones.
  if (moved) permanentRedirect(`/p/${moved}`);
  return { shop, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shop, product: p } = await find((await params).slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const price = priceFor(p, shop.settings.discounts);
  const inStock = (shop.stock[p.code] ?? 0) > 0;
  const name = productTitleWithFinish(p);
  const priceText = price.percentOff > 0 ? `${formatINR(price.price)} (${price.percentOff}% off MRP ${formatINR(price.mrp)})` : `MRP ${formatINR(price.mrp)}`;
  return pageMeta({
    title: `${name} (${p.code})`,
    description: `${QUOTE_MODE ? "Get the best price for" : "Buy"} ${name}, code ${p.code}, online in India. ${priceText} incl. GST. ${inStock ? "In stock. " : ""}Genuine${isRealBrand(p.brand) ? ` ${p.brand}` : ""}, GST invoice, ${BUY_NOTE}.`,
    path: `/p/${p.slug}`,
    image: productImageUrl(p),
    imageAlt: name,
  });
}

/** What Google reads for the product: name, brand, code, picture, price in rupees and stock. */
function productJsonLd(p: Product, price: { price: number }, left: number, description: string) {
  const url = absolute(`/p/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: productTitleWithFinish(p),
    description,
    sku: p.code,
    mpn: p.code,
    url,
    image: [productImageUrl(p)],
    brand: isRealBrand(p.brand) ? { "@type": "Brand", name: p.brand } : undefined,
    color: finishWords(p) || undefined,
    category: `${p.menu} > ${prettySub(p.subCategory)}`,
    inProductGroupWithID: p.group,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: price.price.toFixed(2),
      availability: left > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", "@id": `${absolute("/")}#store`, name: STORE.name },
    },
  };
}

const TONE = { ok: "text-ok", low: "text-bronze", out: "text-sale" } as const;

export default async function ProductPage({ params }: Props) {
  const { shop, product: p } = await find((await params).slug);
  if (!p) notFound();
  const group = shop.groupById.get(p.group)!;
  const price = priceFor(p, shop.settings.discounts);
  const { user, account } = await currentAccount();
  const left = shop.stock[p.code] ?? 0;
  const s = stockLabel(left, QUOTE_MODE);
  const needs = p.alsoNeeds.map((c) => shop.byCode.get(c)).filter((x) => x && shop.products.includes(x));
  const sameFinish = shop.groups
    .filter((g) => g.id !== group.id && g.lead.menu === p.menu && g.variants.some((v) => v.finishFamily === p.finishFamily) && (shop.stock[g.lead.code] ?? 0) > 0)
    .sort((a, b) => shop.priceOf(b.lead) - shop.priceOf(a.lead))
    .slice(0, 4);
  const story = FINISH_STORY[p.finishFamily];
  const related = p.series
    ? shop.groups.filter((g) => g.id !== group.id && g.lead.brand === p.brand && g.lead.series === p.series).slice(0, 4)
    : [];

  const description = `${productTitleWithFinish(p)}. ${prettySub(p.subCategory)} from the ${p.category.toLowerCase()} range${p.series && p.series !== p.brand ? `, ${p.series.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())} collection` : ""}. Product code ${p.code}.`;

  return (
    <>
    <JsonLd
      data={[
        productJsonLd(p, price, left, description),
        breadcrumbJsonLd([
          ["Home", "/"],
          [p.menu, `/c/${slugify(p.menu)}`],
          [prettySub(p.subCategory), `/c/${slugify(p.menu)}?sub=${encodeURIComponent(p.subCategory)}`],
          [productTitle(p), `/p/${p.slug}`],
        ]),
      ]}
    />
    <div className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-8">
      <nav aria-label="Breadcrumb" className="eyebrow !text-[10px] text-muted mb-8 flex gap-2 flex-wrap [&>a]:link-line">
        <Link href="/">Home</Link> / <Link href={`/c/${slugify(p.menu)}`}>{p.menu}</Link> /{" "}
        <Link href={`/c/${slugify(p.menu)}?sub=${encodeURIComponent(p.subCategory)}`}>{prettySub(p.subCategory)}</Link>
      </nav>
      <div className="grid gap-12 lg:gap-20 lg:grid-cols-[1.15fr_1fr]">
        <div className="lg:sticky lg:top-40 self-start">
          <div className="relative">
            <ProductImage product={p} tone="dark" className="aspect-[4/5] sm:aspect-square" />
            <span className="absolute top-5 left-5 eyebrow !text-[10px] text-gold">{p.finish}</span>
            {p.tier === "Luxury" && <span className="absolute top-5 right-5 border border-gold/50 text-gold text-[10px] tracking-[0.18em] uppercase px-2.5 py-1">Luxury collection</span>}
          </div>
          {group.variants.length > 1 && (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-3 mt-3">
              {group.variants.slice(0, 6).map((v) => (
                <Link key={v.code} href={`/p/${v.slug}`} aria-label={v.finish} className={`group block outline outline-1 outline-offset-2 ${v.code === p.code ? "outline-gold" : "outline-transparent hover:outline-line"}`}>
                  <ProductImage product={v} tone="dark" className="aspect-square" />
                </Link>
              ))}
            </div>
          )}
          {!hasPhoto(p.code) && <p className="text-[11px] text-muted mt-3">Illustration in the chosen finish. Product photography coming soon.</p>}
          {hasPhoto(p.code) && <p className="text-[11px] text-muted mt-3">Photo: {p.brand}. Finish shown may vary slightly on screen.</p>}
        </div>
        <div className="flex flex-col gap-5 lg:pt-4">
          <p className="eyebrow text-bronze flex items-center gap-4"><span className="w-10 h-px bg-bronze" aria-hidden="true" />{p.brand}{p.series ? ` · ${p.series.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}` : ""}</p>
          <h1 className="font-display font-normal text-[40px] md:text-[54px] leading-[1.05]">{displayName(p.name)}</h1>
          <p className="text-xs tracking-[0.15em] uppercase text-muted">Code {p.code}</p>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="font-display text-[40px] leading-none">{formatINR(price.price)}</span>
            {price.percentOff > 0 && (
              <>
                <s className="text-muted">{formatINR(price.mrp)}</s>
                <span className="bg-sale text-cream text-[11px] tracking-[0.15em] uppercase px-2.5 py-1">{price.percentOff}% off</span>
              </>
            )}
          </div>
          <p className="text-xs text-muted -mt-3">{shop.trade > 0 ? "Your trade price. " : ""}{price.percentOff > 0 ? `MRP ${formatINR(price.mrp)}. ` : "MRP. "}Inclusive of {p.gstPercent}% GST.</p>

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
          <BuyBox code={p.code} max={left} name={`${p.brand} ${displayName(p.name)} (${p.finish})`} />
          <SaveToList code={p.code} signedIn={Boolean(user)} lists={(account?.lists ?? []).map((l) => ({ id: l.id, name: l.name, count: l.lines.length }))} />
          <PinCheck code={p.code} />
          <ul className="grid grid-cols-3 gap-3 border-y border-line py-5 text-[12px] text-muted text-center">
            {[
              ["Genuine, authorised", "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4"],
              ["GST invoice", "M6 3h9l3 3v15H6zM9 10h6M9 14h6"],
              ["Pickup or delivery", "M3 7h11v9H3zM14 10h4l3 3v3h-7"],
            ].map(([t, d]) => (
              <li key={t} className="flex flex-col items-center gap-2">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#76603b" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
                {t}
              </li>
            ))}
          </ul>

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

          <p className="text-sm text-muted leading-relaxed mt-2">{description}</p>
          <p className="eyebrow mt-4">Specifications</p>
          <dl className="grid grid-cols-[140px_1fr] text-sm -mt-1 [&>dt]:py-3 [&>dd]:py-3 [&>dt]:border-b [&>dd]:border-b [&>*]:border-line">
            <dt className="text-muted">Brand</dt><dd>{isRealBrand(p.brand) ? <Link href={`/brand/${slugify(p.brand)}`} className="underline underline-offset-4 decoration-line hover:decoration-ink">{p.brand}</Link> : p.brand}</dd>
            {p.series && (<><dt className="text-muted">Series</dt><dd className="capitalize">{p.series.toLowerCase()}</dd></>)}
            <dt className="text-muted">Category</dt><dd>{p.category} · {prettySub(p.subCategory)}</dd>
            <dt className="text-muted">Finish</dt><dd>{p.finish}{p.finishCode ? ` (${p.finishCode})` : ""}</dd>
            <dt className="text-muted">Type</dt><dd>{p.type}</dd>
            {p.tier && (<><dt className="text-muted">Collection</dt><dd>{p.tier}</dd></>)}
            {p.fragile && (<><dt className="text-muted">Handling</dt><dd>Fragile, packed with extra care</dd></>)}
          </dl>
        </div>
      </div>

    </div>

    {story && (
      <section className="relative bg-[#20211f] text-cream overflow-hidden mt-28">
        <Stone glowX={0.2} />
        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-20 md:py-28 grid md:grid-cols-[380px_1fr] gap-12 md:gap-20 items-center">
          <span className="brushed block aspect-[4/3] md:aspect-square shadow-2xl" style={{ background: FINISH_SWATCH[p.finishFamily] }} aria-hidden="true" />
          <div>
            <p className="eyebrow text-gold mb-6 flex items-center gap-4"><span className="w-10 h-px bg-gold" aria-hidden="true" />The finish</p>
            <h2 className="font-display font-normal text-[44px] md:text-[64px] leading-none">{p.finish}</h2>
            <p className="text-[#ece7de] text-lg leading-relaxed mt-6 max-w-[560px]">{story}</p>
            <Link href={`/finish/${slugify(p.finishFamily)}`} className="btn !bg-transparent !border-gold !text-cream hover:!bg-gold hover:!text-ink mt-10">
              Everything in {p.finishFamily === "Black" ? "matte black" : p.finishFamily.toLowerCase()}
            </Link>
          </div>
        </div>
      </section>
    )}

    <div className="mx-auto max-w-[1360px] px-4 sm:px-8">
      {sameFinish.length > 0 && (
        <section className="pt-24">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-12">
            <div>
              <p className="eyebrow text-bronze mb-4">Complete the room</p>
              <h2 className="font-display text-[40px] md:text-[52px] leading-none">Also in {p.finishFamily === "Black" ? "matte black" : p.finishFamily.toLowerCase()}</h2>
            </div>
            <Link href={`/finish/${slugify(p.finishFamily)}`} className="eyebrow !text-[11px] link-line">View all</Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-14">
            {sameFinish.map((g) => (
              <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-24 pt-20 border-t border-line">
          <p className="eyebrow text-bronze mb-4">The collection</p>
          <h2 className="font-display text-[40px] md:text-[52px] leading-none mb-12">More from this collection</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-14">
            {related.map((g) => (
              <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
            ))}
          </div>
        </section>
      )}
    </div>
    </>
  );
}
