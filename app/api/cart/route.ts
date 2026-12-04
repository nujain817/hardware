import { NextResponse } from "next/server";
import { loadShop } from "@/lib/shop";
import { displayName } from "@/lib/services/catalog";
import { deliveryOptions, isValidPin } from "@/lib/services/delivery";
import { priceFor } from "@/lib/services/pricing";
import type { CartLine } from "@/lib/types";

/** Prices a cart on the server: current prices, discounts, stock and (with a PIN) delivery options. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { lines?: CartLine[]; pin?: string };
  const shop = await loadShop();
  const visible = new Set(shop.products.map((p) => p.code));
  const items = (Array.isArray(body.lines) ? body.lines : []).slice(0, 100).map((l) => {
    const p = shop.byCode.get(String(l.code));
    const qty = Math.max(1, Math.floor(Number(l.qty)) || 1);
    if (!p || !visible.has(p.code)) return { code: String(l.code), qty, available: false as const };
    const price = priceFor(p, shop.settings.discounts);
    return {
      code: p.code,
      qty,
      available: true as const,
      name: displayName(p.name),
      brand: p.brand,
      finish: p.finish,
      finishFamily: p.finishFamily,
      menu: p.menu,
      category: p.category,
      subCategory: p.subCategory,
      slug: p.slug,
      mrp: price.mrp,
      price: price.price,
      stock: shop.stock[p.code] ?? 0,
      alsoNeeds: p.alsoNeeds,
    };
  });
  const ok = items.filter((i) => i.available);
  const subtotal = ok.reduce((t, i) => t + (i.available ? i.price * i.qty : 0), 0);
  const pin = body.pin ?? "";
  const delivery = isValidPin(pin)
    ? deliveryOptions(ok.map((i) => ({ product: shop.byCode.get(i.code)!, qty: i.qty })), pin, subtotal, shop.settings.delivery)
    : null;
  return NextResponse.json({ items, subtotal, delivery });
}
