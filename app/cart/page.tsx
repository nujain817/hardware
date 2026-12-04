import { CartView } from "@/components/cart-view";

export const metadata = { title: "Your bag" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <h1 className="font-display text-5xl mb-10">Your bag</h1>
      <CartView />
    </div>
  );
}
