import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { razorpayEnabled } from "@/lib/adapters/razorpay";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/checkout");
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <h1 className="font-display text-5xl mb-2">Checkout</h1>
      <p className="text-muted mb-10">Signed in as {user.email}</p>
      <CheckoutForm name={user.name} testPayments={!razorpayEnabled} />
    </div>
  );
}
