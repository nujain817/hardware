import { loadShop } from "@/lib/shop";
import { STORE } from "@/lib/store-config";
import { isRealBrand, prettySub } from "@/lib/services/catalog";
import { priceFor } from "@/lib/services/pricing";
import { absolute, finishWords, productImageUrl, productTitleWithFinish } from "@/lib/seo";
import { hasPhoto } from "@/lib/photos";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tag = (name: string, value: string | undefined) => (value ? `<g:${name}>${esc(value)}</g:${name}>` : "");

/**
 * Product list for Google Merchant Center (free listings in Google Shopping).
 * Add this address in Merchant Center as a "scheduled fetch" feed; Google re-reads it daily.
 * By default only products with real photos are listed, because Google turns down drawings.
 * Add ?all=1 to list everything.
 */
export async function GET(req: Request) {
  const shop = await loadShop();
  const all = new URL(req.url).searchParams.get("all") === "1";
  const items = shop.products
    .filter((p) => p.mrp > 0 && (all || hasPhoto(p.code)))
    .map((p) => {
      const price = priceFor(p, shop.settings.discounts);
      const finish = finishWords(p);
      const title = productTitleWithFinish(p).slice(0, 150);
      return `<item>
${tag("id", p.code)}
${tag("title", title)}
${tag("description", `${title}. ${prettySub(p.subCategory)}. Product code ${p.code}. Genuine, with GST invoice.`)}
${tag("link", absolute(`/p/${p.slug}`))}
${tag("image_link", productImageUrl(p))}
${tag("availability", (shop.stock[p.code] ?? 0) > 0 ? "in_stock" : "out_of_stock")}
${tag("price", `${p.mrp.toFixed(2)} INR`)}
${price.percentOff > 0 ? tag("sale_price", `${price.price.toFixed(2)} INR`) : ""}
${tag("brand", isRealBrand(p.brand) ? p.brand : STORE.name)}
${tag("mpn", p.code)}
${tag("condition", "new")}
${tag("color", finish || undefined)}
${tag("product_type", `${p.menu} > ${prettySub(p.subCategory)}`)}
${tag("item_group_id", p.group)}
</item>`.replace(/\n+/g, "\n");
    });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${esc(STORE.name)}</title>
<link>${absolute("/")}</link>
<description>${esc(STORE.tagline)}</description>
${items.join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
