import { findBySlug, loadShop } from "@/lib/shop";
import { productCard } from "@/lib/og";
import { productTitle } from "@/lib/seo";
import { formatINR, priceFor } from "@/lib/services/pricing";

/** Sharing-preview picture for one product, used until real photos arrive. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop();
  const { product: p } = findBySlug(shop, slug);
  if (!p) return new Response("Not found", { status: 404 });
  const price = priceFor(p, shop.settings.discounts);
  return productCard(p, {
    title: productTitle(p).replace(new RegExp(`^${p.brand}\\s+`, "i"), ""),
    price: formatINR(price.price),
    mrp: price.percentOff > 0 ? formatINR(price.mrp) : undefined,
    percentOff: price.percentOff,
  });
}
