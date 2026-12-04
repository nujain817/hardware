import Link from "next/link";
import { loadShop } from "@/lib/shop";
import { FINISH_SWATCH, slugify } from "@/lib/services/catalog";
import { ProductCard } from "@/components/product-card";

const FEATURED_FINISHES = ["Gold", "Bronze", "Rose Gold", "Black", "Nickel", "Chrome"];
const COLLECTIONS = [
  { brand: "Brizo", series: "Litze" },
  { brand: "Kohler", series: "STATEMENT" },
  { brand: "Brizo", series: "Kintsu" },
];

export default async function Home() {
  const shop = await loadShop();
  const familyCount = new Map<string, number>();
  for (const g of shop.groups)
    for (const f of new Set(g.variants.map((v) => v.finishFamily))) familyCount.set(f, (familyCount.get(f) ?? 0) + 1);

  // Curated: luxury and premium pieces in stock, most expensive first.
  const curated = shop.groups
    .filter((g) => (g.lead.tier === "Luxury" || g.lead.tier === "Premium" || g.lead.mrp > 40000) && (shop.stock[g.lead.code] ?? 0) > 0)
    .sort((a, b) => shop.priceOf(b.lead) - shop.priceOf(a.lead))
    .slice(0, 8);

  const collections = COLLECTIONS.map((c) => ({
    ...c,
    count: shop.groups.filter((g) => g.lead.brand === c.brand && g.lead.series === c.series).length,
  })).filter((c) => c.count > 0);

  return (
    <>
      <section className="relative bg-[#3a332c] text-cream min-h-[560px] md:min-h-[680px] flex items-end">
        <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-8 pb-16 md:pb-20">
          <p className="eyebrow text-gold mb-5">The gold edit</p>
          <h1 className="font-display text-5xl md:text-[88px] leading-none max-w-[860px]">
            Water, <em className="text-gold">dressed in gold</em>
          </h1>
          <p className="mt-7 mb-9 text-lg leading-relaxed text-[#f2ebe0] max-w-[520px]">
            Showers, basins and fittings from Brizo, Kohler, Duravit and Delta, in over sixty finishes.
          </p>
          <Link href="/finish/gold" className="btn !bg-transparent !border-gold !text-cream hover:!bg-gold hover:!text-ink">
            Discover the collection
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-24">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-10">
          <h2 className="font-display text-4xl md:text-5xl">Choose your finish</h2>
          <p className="max-w-[420px] text-muted leading-relaxed">
            Every fixture in a room in one finish. Start with the metal, and we&apos;ll show you everything made in it.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {FEATURED_FINISHES.map((f) => (
            <Link key={f} href={`/finish/${slugify(f)}`} className="flex flex-col gap-3">
              <span className="h-44 md:h-56" style={{ background: FINISH_SWATCH[f] }} />
              <span className="eyebrow">{f === "Black" ? "Matte Black" : f}</span>
              <span className="text-[13px] text-muted -mt-2">{familyCount.get(f) ?? 0} pieces</span>
            </Link>
          ))}
        </div>
      </section>

      {collections.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-24">
          <h2 className="font-display text-4xl md:text-5xl mb-10">Signature collections</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {collections.map((c) => (
              <Link key={c.series} href={`/search?q=${encodeURIComponent(c.series)}&brand=${encodeURIComponent(c.brand)}`} className="flex flex-col gap-3">
                <div className="h-80 md:h-[440px] bg-stone grid place-items-center text-xs text-muted">[Collection photo]</div>
                <span className="eyebrow text-bronze">{c.brand}</span>
                <span className="font-display text-3xl -mt-1 capitalize">{c.series.toLowerCase()}</span>
                <span className="eyebrow !text-[11px] text-muted">{c.count} pieces · Explore</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="bg-sand border-y border-line mt-24">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-20">
          <div className="flex flex-wrap justify-between items-baseline gap-3 mb-10">
            <h2 className="font-display text-4xl md:text-5xl">Curated pieces</h2>
            <Link href="/search?sort=price-desc&inStock=1" className="eyebrow !text-[11px]">View all</Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
            {curated.map((g) => (
              <ProductCard key={g.id} group={g} stock={shop.stock} discounts={shop.settings.discounts} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-4 sm:px-8 py-24 text-center">
        <p className="eyebrow text-bronze mb-6">Our promise</p>
        <p className="font-display italic text-3xl md:text-[40px] leading-snug">
          Genuine pieces from the world&apos;s finest bath makers, priced at MRP and delivered with care, or ready for pickup at our showroom.
        </p>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 py-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Authorised brands", "Brizo, Kohler, Duravit, Delta and more."],
            ["Pay your way", "UPI, cards, net banking or cash on delivery."],
            ["Delivery or pickup", "See the fee for your PIN code before you pay."],
            ["GST billing", "A GST invoice with every order."],
          ].map(([t, d]) => (
            <div key={t}>
              <p className="eyebrow mb-2.5">{t}</p>
              <p className="text-sm text-muted leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
