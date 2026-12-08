import type { MetadataRoute } from "next";
import { loadShop } from "@/lib/shop";
import { FINISH_SWATCH, isRealBrand, slugify } from "@/lib/services/catalog";
import { absolute, productImageUrl } from "@/lib/seo";

// Built on request so new products from the daily Excel upload show up straight away.
export const dynamic = "force-dynamic";

/** Every page Google should know about: home, categories, sub-categories, finishes, brands, products. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shop = await loadShop();
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly", images?: string[]) =>
    ({ url: absolute(path), lastModified: now, changeFrequency, priority, ...(images ? { images } : {}) });

  const subs = new Map<string, number>();
  for (const g of shop.groups) {
    const k = `${g.lead.menu}|${g.lead.subCategory}`;
    subs.set(k, (subs.get(k) ?? 0) + 1);
  }
  const families = new Set(shop.groups.flatMap((g) => g.variants.map((v) => v.finishFamily)));
  const brands = new Set(shop.products.map((p) => p.brand).filter(isRealBrand));

  return [
    page("/", 1, "daily"),
    page("/offers", 0.7, "daily"),
    ...shop.menus.map((m) => page(`/c/${slugify(m.name)}`, 0.9, "daily")),
    // Sub-categories with at least 3 items, e.g. "Wall-hung WC".
    ...[...subs.entries()]
      .filter(([k, n]) => n >= 3 && k.split("|")[1])
      .map(([k]) => {
        const [menu, sub] = k.split("|");
        return page(`/c/${slugify(menu)}?sub=${encodeURIComponent(sub)}`, 0.7);
      }),
    ...Object.keys(FINISH_SWATCH).filter((f) => families.has(f) && !["Not applicable", "Other"].includes(f)).map((f) => page(`/finish/${slugify(f)}`, 0.7)),
    ...[...brands].map((b) => page(`/brand/${slugify(b)}`, 0.8)),
    ...shop.products.map((p) => page(`/p/${p.slug}`, 0.6, "weekly", [productImageUrl(p)])),
    page("/contact", 0.4, "monthly"),
    page("/trade", 0.4, "monthly"),
    ...["about", "shipping", "returns"].map((x) => page(`/info/${x}`, 0.3, "monthly")),
  ];
}
