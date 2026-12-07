import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { razorpayEnabled } from "@/lib/adapters/razorpay";
import { isLive } from "@/lib/data";
import { CheckoutForm } from "@/components/checkout-form";
import { QUOTE_MODE } from "@/lib/store-config";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  // Quote mode: no online orders. The bag is where quotes are requested.
  if (QUOTE_MODE) redirect("/cart");
  const user = await getUser();
  if (!user) redirect("/login?next=/checkout");
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <p className="eyebrow text-bronze mb-4">Secure checkout</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[56px] leading-[1.02] mb-3">Checkout</h1>
      <p className="text-muted mb-10">Signed in as {user.email}</p>
      <CheckoutForm name={user.name} testPayments={!razorpayEnabled && !isLive} onlinePayments={razorpayEnabled || !isLive} />
    </div>
  );
}
