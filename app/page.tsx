import Link from "next/link";
import { loadShop } from "@/lib/shop";
import { FINISH_SWATCH, slugify } from "@/lib/services/catalog";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { HeroArt } from "@/components/hero-art";
import { JsonLd } from "@/components/json-ld";
import { pageMeta, storeJsonLd, websiteJsonLd } from "@/lib/seo";
import { BUY_NOTE, QUOTE_MODE, STORE, isPlaceholder } from "@/lib/store-config";

const city = isPlaceholder(STORE.showroom.city) ? "" : STORE.showroom.city;

export const metadata = pageMeta({
  title: `Luxury Bathroom Fittings, Sanitaryware & Tiles Online in India${city ? `, ${city}` : ""} | ${STORE.name}`,
  absoluteTitle: true,
  description: `Shop genuine Kohler, Brizo, Delta and Duravit showers, basin mixers, WCs and kitchen faucets in gold, black, chrome and more. MRP incl. GST, GST invoice, ${BUY_NOTE}${city ? ` and a showroom in ${city}` : " and store pickup"}.`,
  path: "/",
});

const FEATURED_FINISHES = ["Gold", "Bronze", "Rose Gold", "Black", "Nickel", "Chrome"];
const COLLECTIONS = [
  { brand: "Brizo", series: "Litze", note: "Industrial lines, knurled detail" },
  { brand: "Kohler", series: "STATEMENT", note: "Sculpted forms for the main bath" },
  { brand: "Brizo", series: "Kintsu", note: "Soft geometry, Japanese restraint" },
];
const HOUSES = ["Kohler", "Brizo", "Duravit", "Delta", "Roca", "Acquaviva"];

export default async function Home() {
  const shop = await loadShop();
  const familyCount = new Map<string, number>();
  for (const g of shop.groups)
    for (const f of new Set(g.variants.map((v) => v.finishFamily))) familyCount.set(f, (familyCount.get(f) ?? 0) + 1);
  const finishCount = new Set(shop.products.map((p) => p.finish)).size;
  const brandCount = new Set(shop.products.map((p) => p.brand)).size;

  // Curated: luxury and premium pieces in stock, most expensive first.
  const curated = shop.groups
    .filter((g) => (g.lead.tier === "Luxury" || g.lead.tier === "Premium" || g.lead.mrp > 40000) && (shop.stock[g.lead.code] ?? 0) > 0)
    .sort((a, b) => shop.priceOf(b.lead) - shop.priceOf(a.lead))
    .slice(0, 8);

  const collections = COLLECTIONS.map((c) => {
    const groups = shop.groups.filter((g) => g.lead.brand === c.brand && g.lead.series === c.series);
    const lead = groups.find((g) => g.lead.finishFamily === "Gold")?.lead ?? groups[0]?.lead;
    return { ...c, count: groups.length, lead };
  }).filter((c) => c.count > 0 && c.lead);

  return (
    <>
      <JsonLd data={[storeJsonLd(), websiteJsonLd()]} />
      <section className="relative bg-ink text-cream min-h-[600px] md:min-h-[720px] flex items-end overflow-hidden">
        <HeroArt />
        <div className="relative mx-auto w-full max-w-[1360px] px-4 sm:px-8 pb-16 md:pb-24">
          <p className="rise eyebrow text-gold mb-6 flex items-center gap-4">
            <span className="w-10 h-px bg-gold" aria-hidden="true" />
            The Gold Edit
          </p>
          <h1 className="rise rise-2 font-display font-normal text-[52px] md:text-[96px] leading-[0.95] max-w-[820px]">
            Water, <em className="text-gold">dressed in gold</em>
          </h1>
          <p className="rise rise-3 mt-8 text-lg leading-relaxed text-[#e6e0d5] max-w-[500px]">
            {STORE.description} Genuine pieces from the world&rsquo;s finest makers, in {finishCount} finishes.
          </p>
          <p className="rise rise-3 mt-4 mb-10 flex flex-wrap gap-x-2 text-xs sm:text-[13px] tracking-[0.2em] uppercase text-gold max-w-[560px]">
            {STORE.categories.map((c, i) => (
              <span key={c} className="whitespace-nowrap">{c}{i < STORE.categories.length - 1 ? " ·" : ""}</span>
            ))}
          </p>
          <div className="rise rise-4 flex flex-wrap gap-4">
            <Link href="/finish/gold" className="btn btn-pill hover:!bg-cream hover:!text-ink">
              Discover the collection
            </Link>
            <Link href="/c/showers" className="btn !rounded-full !bg-transparent !border-[#cdbb98] !text-cream hover:!bg-cream hover:!text-ink">
              Shop showers
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Brands we carry" className="border-b border-line">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-3">
          <span className="eyebrow !text-[10px] text-muted w-full text-center md:w-auto">Authorised for</span>
          {HOUSES.map((b) => (
            <Link key={b} href={`/brand/${slugify(b)}`} className="font-display text-2xl md:text-[28px] tracking-[0.18em] uppercase text-[#8a8276] hover:text-ink transition-colors">
              {b}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-24 md:pt-32">
        <div className="flex flex-wrap justify-between items-end gap-6 mb-12">
          <div>
            <p className="eyebrow text-bronze mb-4">Shop by finish</p>
            <h2 className="font-display text-[40px] md:text-[56px] leading-none">Choose your finish</h2>
          </div>
          <p className="max-w-[420px] text-muted leading-relaxed">
            Every fixture in a room in one finish. Start with the metal, and we&apos;ll show you everything made in it.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-5">
          {FEATURED_FINISHES.map((f) => (
            <Link key={f} href={`/finish/${slugify(f)}`} className="group flex flex-col gap-4 hover:text-ink">
              <span className="brushed block aspect-[3/4] overflow-hidden shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)]" style={{ background: FINISH_SWATCH[f] }} />
              <span className="flex items-baseline justify-between gap-2">
                <span className="eyebrow link-line">{f === "Black" ? "Matte Black" : f}</span>
                <span className="text-[12px] text-muted">{familyCount.get(f) ?? 0}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {collections.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-24 md:pt-32">
          <div className="mb-12">
            <p className="eyebrow text-bronze mb-4">The houses</p>
            <h2 className="font-display text-[40px] md:text-[56px] leading-none">Signature collections</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {collections.map((c) => (
              <Link key={c.series} href={`/search?q=${encodeURIComponent(c.series)}&brand=${encodeURIComponent(c.brand)}`} className="group relative block overflow-hidden text-cream hover:text-cream">
                <ProductImage product={c.lead!} tone="dark" className="aspect-[4/5]" />
                <div className="absolute inset-x-0 bottom-0 p-7 bg-gradient-to-t from-[#1a1b19]/85 via-[#1a1b19]/40 to-transparent pt-24">
                  <span className="eyebrow text-gold">{c.brand}</span>
                  <span className="block font-display text-4xl capitalize mt-2">{c.series.toLowerCase()}</span>
                  <span className="block text-sm text-[#d9d3c9] mt-1">{c.note}</span>
                  <span className="eyebrow !text-[11px] mt-5 inline-flex items-center gap-3">
                    {c.count} pieces
                    <span className="w-6 h-px bg-current transition-all duration-500 group-hover:w-12" aria-hidden="true" />
                    Explore
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-24 md:pt-32">
        <div className="grid md:grid-cols-[1fr_1.1fr] bg-ink text-cream">
          <div className="p-10 md:p-16 flex flex-col justify-center">
            <p className="eyebrow text-gold mb-6">The showroom</p>
            <p className="font-display text-[34px] md:text-[44px] leading-[1.15]">
              See the finish in person before it goes on your wall.
            </p>
            <p className="text-[#cfc9bf] mt-6 leading-relaxed max-w-[440px]">
              {QUOTE_MODE ? "Visit us to see metals and ceramics side by side. Send us your list online for a quote, then collect from the showroom or have it delivered with care to your site." : "Visit us to see metals and ceramics side by side. Order online to collect from the showroom, or have it delivered with care to your site."}
            </p>
            <Link href="/info/contact" className="eyebrow !text-[11px] text-gold mt-8 link-line self-start hover:text-cream">Visit the showroom</Link>
          </div>
          <dl className="grid grid-cols-2 border-t md:border-t-0 md:border-l border-[#4a423a]">
            {[
              [shop.products.length.toLocaleString("en-IN"), "Pieces in our range"],
              [String(finishCount), "Metal and ceramic finishes"],
              [String(brandCount), "Brands, all authorised"],
              ["MRP", "Fair price, GST invoice every time"],
            ].map(([n, t], i) => (
              <div key={t} className={`p-8 md:p-12 flex flex-col justify-end min-h-[180px] border-[#4a423a] ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""}`}>
                <dt className="sr-only">{t}</dt>
                <dd className="font-display text-5xl md:text-6xl text-gold">{n}</dd>
                <dd className="text-sm text-[#cfc9bf] mt-3">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-sand border-y border-line mt-24 md:mt-32">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-20 md:py-28">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-12">
            <div>
              <p className="eyebrow text-bronze mb-4">Chosen by us</p>
              <h2 className="font-display text-[40px] md:text-[56px] leading-none">Curated pieces</h2>
            </div>
            <Link href="/search?sort=price-desc&inStock=1" className="eyebrow !text-[11px] link-line">View all</Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-14">
            {curated.map((g) => (
              <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-4 sm:px-8 py-28 md:py-36 text-center">
        <p className="eyebrow text-bronze mb-8">Our promise</p>
        <p className="font-display italic text-[30px] md:text-[44px] leading-snug">
          Genuine pieces from the world&apos;s finest bath makers, priced at MRP and delivered with care, or ready for pickup at our showroom.
        </p>
        <span className="block w-16 h-px bg-bronze mx-auto mt-10" aria-hidden="true" />
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Authorised brands", "Brizo, Kohler, Duravit, Delta and more.", "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"],
            QUOTE_MODE ? ["Free quotes", "Send your list and we reply with our best price. No payment online.", "M3 7h18v10H3zM3 11h18M7 15h3"] : ["Pay your way", "Cash on delivery.", "M3 7h18v10H3zM3 11h18M7 15h3"],
            ["Delivery or pickup", "See the delivery fee for your PIN code on every product.", "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1"],
            ["GST billing", "A GST invoice with every purchase.", "M6 3h9l3 3v15H6zM9 10h6M9 14h6M9 18h4"],
          ].map(([t, d, icon]) => (
            <div key={t} className="flex gap-4">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#76603b" strokeWidth="1.2" strokeLinejoin="round" className="shrink-0 mt-0.5" aria-hidden="true">
                <path d={icon} />
              </svg>
              <div>
                <p className="eyebrow mb-2.5">{t}</p>
                <p className="text-sm text-muted leading-relaxed">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
