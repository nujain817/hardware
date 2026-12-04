import "server-only";
import { cache } from "react";
import { repo } from "./data/index.ts";
import { groupProducts, visibleProducts, withSlugs, type ProductGroup } from "./services/catalog.ts";
import { priceFor } from "./services/pricing.ts";
import { availableStock } from "./services/stock.ts";
import type { Product, Settings, StockMap } from "./types.ts";

export type Shop = {
  settings: Settings;
  products: Product[];
  byCode: Map<string, Product>;
  groups: ProductGroup[];
  groupById: Map<string, ProductGroup>;
  stock: StockMap;
  priceOf: (p: Product) => number;
  /** Old product URL → current one, so links shared before the URL change still work. */
  legacySlugs: Map<string, string>;
  menus: { name: string; count: number }[];
};

/** Everything a shop page needs, loaded once per request. */
export const loadShop = cache(async (): Promise<Shop> => {
  const [{ products: raw, stock: excel }, settings, orders] = await Promise.all([
    repo.getCatalog(),
    repo.getSettings(),
    repo.listOpenOrders(),
  ]);
  const { products: all, legacy: legacySlugs } = withSlugs(raw);
  const stock = availableStock(excel, orders);
  const products = visibleProducts(all, settings);
  const groups = groupProducts(products, stock);
  const counts = new Map<string, number>();
  for (const g of groups) counts.set(g.lead.menu, (counts.get(g.lead.menu) ?? 0) + 1);
  const menus = [
    ...settings.menuOrder.filter((m) => counts.has(m)),
    ...[...counts.keys()].filter((m) => !settings.menuOrder.includes(m)),
  ].map((name) => ({ name, count: counts.get(name) ?? 0 }));
  return {
    settings,
    products,
    byCode: new Map(all.map((p) => [p.code, p])),
    groups,
    groupById: new Map(groups.map((g) => [g.id, g])),
    stock,
    priceOf: (p) => priceFor(p, settings.discounts).price,
    legacySlugs,
    menus,
  };
});

/** A product by its URL. Old (long) URLs give the new one to redirect to. */
export function findBySlug(shop: Shop, slug: string): { product?: Product; moved?: string } {
  const product = shop.products.find((p) => p.slug === slug);
  if (product) return { product };
  const moved = shop.legacySlugs.get(slug);
  return moved && shop.products.some((p) => p.slug === moved) ? { moved } : {};
}
