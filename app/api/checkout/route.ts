import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getUser } from "@/lib/auth";
import { isLive, repo } from "@/lib/data";
import { loadShop } from "@/lib/shop";
import { buildOrder, type CheckoutInput } from "@/lib/services/orders";
import { createRazorpayOrder, razorpayEnabled } from "@/lib/adapters/razorpay";
import { sendOrderEmails } from "@/lib/adapters/email";
import { QUOTE_MODE } from "@/lib/store-config";

export async function POST(req: Request) {
  if (QUOTE_MODE) return NextResponse.json({ errors: ["Online orders are switched off. Please request a quote from your bag."] }, { status: 403 });
  const user = await getUser();
  if (!user) return NextResponse.json({ errors: ["Please sign in to place your order."] }, { status: 401 });
  const input = (await req.json().catch(() => null)) as CheckoutInput | null;
  if (!input) return NextResponse.json({ errors: ["Something went wrong. Please try again."] }, { status: 400 });

  const shop = await loadShop();
  const built = buildOrder(input, {
    email: user.email,
    byCode: shop.byCode,
    visible: new Set(shop.products.map((p) => p.code)),
    stock: shop.stock,
    settings: shop.settings,
    now: new Date(),
    id: randomUUID(),
  });
  if ("errors" in built) return NextResponse.json({ errors: built.errors }, { status: 422 });
  const order = built.order;

  if (order.payment === "online" && !razorpayEnabled && isLive)
    return NextResponse.json({ errors: ["Online payment isn't available yet. Please choose cash on delivery."] }, { status: 422 });
  if (order.payment === "online" && razorpayEnabled) {
    try {
      order.razorpayOrderId = await createRazorpayOrder(order.total, order.number);
    } catch (e) {
      console.error(e);
      return NextResponse.json({ errors: ["Online payment is unavailable right now. Try cash on delivery or try again shortly."] }, { status: 502 });
    }
  }
  await repo.createOrder(order);

  if (order.payment === "cod") {
    await sendOrderEmails(order);
    return NextResponse.json({ orderId: order.id, next: "done" });
  }
  if (order.razorpayOrderId) {
    return NextResponse.json({
      orderId: order.id,
      next: "razorpay",
      razorpay: { key: process.env.RAZORPAY_KEY_ID, orderId: order.razorpayOrderId, amount: Math.round(order.total * 100), name: order.customer.name, email: order.customer.email, phone: order.customer.phone },
    });
  }
  return NextResponse.json({ orderId: order.id, next: "test-payment" });
}
