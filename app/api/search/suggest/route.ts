import { NextResponse } from "next/server";
import { loadShop } from "@/lib/shop";
import { displayName, filterGroups, prettySub, slugify, spellingFix } from "@/lib/services/catalog";
import { formatINR } from "@/lib/services/pricing";

/** Products and categories shown under the search box while the customer types. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ products: [], categories: [] });
  const shop = await loadShop();
  const results = filterGroups(shop.groups, { q }, shop.stock, shop.priceOf);
  const cats = new Map<string, { label: string; href: string; count: number }>();
  for (const g of results) {
    const key = `${g.lead.menu}|${g.lead.subCategory}`;
    const c = cats.get(key);
    if (c) c.count++;
    else cats.set(key, { label: `${prettySub(g.lead.subCategory)} in ${g.lead.menu}`, href: `/c/${slugify(g.lead.menu)}?sub=${encodeURIComponent(g.lead.subCategory)}`, count: 1 });
  }
  return NextResponse.json(
    {
      total: results.length,
      fixed: spellingFix(q, shop.groups) ?? null,
      categories: [...cats.values()].sort((a, b) => b.count - a.count).slice(0, 3),
      products: results.slice(0, 6).map((g) => ({
        name: displayName(g.lead.name),
        brand: g.lead.brand,
        code: g.lead.code,
        href: `/p/${g.lead.slug}`,
        price: formatINR(shop.priceOf(g.lead)),
        inStock: g.variants.some((v) => (shop.stock[v.code] ?? 0) > 0),
      })),
    },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
