import { CartView } from "@/components/cart-view";
import { QUOTE_MODE } from "@/lib/store-config";
import { currentAccount } from "@/lib/accounts";

export const metadata = { title: QUOTE_MODE ? "Your quote list" : "Your bag", robots: { index: false } };

export default async function CartPage() {
  const { user, account } = await currentAccount();
  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-12">
      <p className="eyebrow text-bronze mb-4">{QUOTE_MODE ? "Request a quote" : "Shopping bag"}</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[56px] leading-[1.02] mb-12">{QUOTE_MODE ? "Your quote list" : "Your bag"}</h1>
      <CartView user={user && { name: account?.name || user.name, email: user.email, phone: account?.phone || user.phone }} listNames={user ? (account?.lists ?? []).map((l) => l.name) : null} />
    </div>
  );
}
