import { notFound } from "next/navigation";
import { STORE } from "@/lib/store-config";
import { pageMeta, storeJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

/** Policy and info pages. Wording is a starting draft for the owner to review. */
const PAGES: Record<string, { title: string; body: string[] }> = {
  about: { title: "About us", body: [`${STORE.name}: ${STORE.tagline.toLowerCase()}. ${STORE.description}`, `We bring together ${STORE.categories.slice(0, -1).join(", ").toLowerCase()} and ${STORE.categories[STORE.categories.length - 1].toLowerCase()}, with genuine products from Kohler, Brizo, Delta, Duravit and other leading makers, at MRP with a GST invoice.`, "Visit our showroom to see finishes in person, or shop online with delivery or store pickup."] },
  shipping: { title: "Delivery & pickup", body: ["Choose store pickup (free), local delivery to nearby PIN codes, or courier anywhere in India. The fee for your PIN code is shown on each product and at checkout before you pay.", "Fragile items such as basins and WCs are packed with extra care. We'll call you before delivery."] },
  returns: { title: "Returns & cancellation", body: ["You can cancel an order before it is dispatched for a full refund.", "[Owner to confirm: return window, condition of goods, who pays return delivery, how refunds are paid and how long they take.]"] },
  privacy: { title: "Privacy policy", body: ["We use your name, email, phone and address only to process and deliver your orders and to contact you about them. Payments are handled by Razorpay; we never see or store your card details.", "[Owner to confirm with a legal adviser before launch.]"] },
  terms: { title: "Terms of use", body: ["Prices are MRP inclusive of GST unless a discount is shown. Stock shown is updated daily and may change; we'll contact you if an item becomes unavailable after ordering.", "[Owner to confirm with a legal adviser before launch.]"] },
  contact: { title: "Contact us", body: [`Showroom: ${STORE.address}`, `Phone: ${STORE.phone}`, `Email: ${STORE.email}`] },
};

export function generateStaticParams() {
  return Object.keys(PAGES).map((page) => ({ page }));
}

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const p = PAGES[page];
  if (!p) return { title: "Not found", robots: { index: false } };
  return pageMeta({ title: p.title, description: p.body.filter((t) => !t.startsWith("[")).join(" ").replace(/\[[^\]]*\]/g, "").trim() || p.title, path: `/info/${page}` });
}

export default async function InfoPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const p = PAGES[page];
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-[720px] px-4 sm:px-8 pt-14">
      {(page === "contact" || page === "about") && <JsonLd data={storeJsonLd()} />}
      <p className="eyebrow !text-[11px] text-bronze mb-5 flex items-center gap-4"><span className="w-10 h-px bg-gold" aria-hidden="true" />{STORE.name}</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[56px] leading-[1.02] mb-10">{p.title}</h1>
      {p.body.map((t) => <p key={t} className="mb-5 leading-relaxed">{t}</p>)}
    </div>
  );
}
