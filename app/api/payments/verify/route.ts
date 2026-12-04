import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { isLive, repo } from "@/lib/data";
import { razorpayEnabled, verifyRazorpaySignature } from "@/lib/adapters/razorpay";
import { sendOrderEmails } from "@/lib/adapters/email";

type Body = { orderId: string; razorpay_payment_id?: string; razorpay_order_id?: string; razorpay_signature?: string; test?: boolean };

/** Marks an online order as paid once Razorpay's signature checks out (or a test payment in preview). */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Body;
  const order = await repo.getOrder(String(b.orderId ?? ""));
  if (!order || order.customer.email !== user.email) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.paid) return NextResponse.json({ ok: true });

  if (razorpayEnabled) {
    const valid =
      b.razorpay_order_id === order.razorpayOrderId &&
      verifyRazorpaySignature(order.razorpayOrderId ?? "", b.razorpay_payment_id ?? "", b.razorpay_signature ?? "");
    if (!valid) return NextResponse.json({ error: "We couldn't confirm the payment." }, { status: 400 });
  } else if (isLive || !b.test) {
    return NextResponse.json({ error: "Payment details missing." }, { status: 400 });
  }
  const updated = await repo.updateOrder(order.id, { paid: true, status: "placed" });
  if (updated) await sendOrderEmails(updated);
  return NextResponse.json({ ok: true });
}
