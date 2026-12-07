import { CartView } from "@/components/cart-view";
import { QUOTE_MODE } from "@/lib/store-config";

export const metadata = { title: QUOTE_MODE ? "Your quote list" : "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <p className="eyebrow text-bronze mb-4">{QUOTE_MODE ? "Request a quote" : "Shopping bag"}</p>
      <h1 className="font-display text-[48px] md:text-[64px] leading-none mb-12">{QUOTE_MODE ? "Your quote list" : "Your bag"}</h1>
      <CartView />
    </div>
  );
}
