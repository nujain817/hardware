import { notFound } from "next/navigation";
import { BUY_NOTE } from "@/lib/store-config";
import type { Metadata } from "next";
import { loadShop, type Shop } from "@/lib/shop";
import { isRealBrand, slugify } from "@/lib/services/catalog";
import { Listing, type SearchParams } from "@/components/listing";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, onlyParams, pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ brand: string }>; searchParams: Promise<SearchParams> };

/** A line about each of the main makers. Others get a general line. */
const BRAND_INTRO: Record<string, string> = {
  Kohler: "American bath and kitchen design since 1873: showers, basin mixers, WCs and kitchen faucets made to last.",
  Brizo: "Fashion-led faucets and showers from the USA, with sculpted forms and rich finishes like gold and matte black.",
  Delta: "Dependable American faucets and showers, known for smart engineering such as Touch2O and H2Okinetic sprays.",
  Duravit: "German sanitaryware and bathroom furniture with clean lines, from wall-hung WCs to basins and vanities.",
  Roca: "Spanish bathroom makers with a century of experience in sanitaryware, basins and fittings.",
  Acquaviva: "Spas, steam rooms, whirlpool baths and wellness systems for the home.",
  Schell: "German flush valves and fittings for commercial and home washrooms.",
};

function brandOf(shop: Shop, slug: string) {
  return [...new Set(shop.products.map((p) => p.brand))].find((b) => isRealBrand(b) && slugify(b) === slug);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ brand }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const name = brandOf(shop, brand);
  if (!name) return { title: "Not found", robots: { index: false } };
  const pool = shop.groups.filter((g) => g.lead.brand === name);
  const byMenu = new Map<string, number>();
  for (const g of pool) byMenu.set(g.lead.menu, (byMenu.get(g.lead.menu) ?? 0) + 1);
  const kinds = [...byMenu.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => m.toLowerCase()).join(", ");
  const meta = pageMeta({
    title: `${name} Fittings & Sanitaryware | Buy ${name} online in India`,
    description: `${BRAND_INTRO[name] ?? `Genuine ${name} products, sold at MRP with a GST invoice.`} Shop ${pool.length.toLocaleString("en-IN")} ${name} pieces${kinds ? ` across ${kinds}` : ""}. ${BUY_NOTE[0].toUpperCase() + BUY_NOTE.slice(1)}.`,
    path: `/brand/${brand}`,
  });
  if (!onlyParams(sp, [])) meta.robots = { index: false, follow: true };
  return meta;
}

export default async function BrandPage({ params, searchParams }: Props) {
  const [{ brand }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const name = brandOf(shop, brand);
  if (!name) notFound();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], [name, `/brand/${brand}`]])} />
      <Listing
        shop={shop}
        title={name}
        intro={BRAND_INTRO[name] ?? `Genuine ${name} pieces, at MRP with a GST invoice.`}
        base={`/brand/${brand}`}
        sp={sp}
        scope={{ brand: [name] }}
      />
    </>
  );
}
