import { CartView } from "@/components/cart-view";

export const metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <p className="eyebrow text-bronze mb-4">Shopping bag</p>
      <h1 className="font-display text-[48px] md:text-[64px] leading-none mb-12">Your bag</h1>
      <CartView />
    </div>
  );
}
