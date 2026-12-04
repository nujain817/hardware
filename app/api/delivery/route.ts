import { NextResponse } from "next/server";
import { loadShop } from "@/lib/shop";
import { deliveryOptions, isValidPin } from "@/lib/services/delivery";

/** Delivery choices and fees for one product (qty 1) to a PIN code. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const pin = url.searchParams.get("pin") ?? "";
  const code = url.searchParams.get("code") ?? "";
  if (!isValidPin(pin)) return NextResponse.json({ error: "Enter a valid 6-digit PIN code." }, { status: 400 });
  const shop = await loadShop();
  const p = shop.byCode.get(code);
  if (!p) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  return NextResponse.json({ options: deliveryOptions([{ product: p, qty: 1 }], pin, shop.priceOf(p), shop.settings.delivery) });
}
