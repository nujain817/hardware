import { notFound } from "next/navigation";
import { QUOTE_MODE, STORE, whatsappDisplay } from "@/lib/store-config";
import { pageMeta, storeJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { Stone } from "@/components/stone";
import { AccentTitle } from "@/components/accent-title";

/** Visitor statistics tools switched on in Netlify, named in the privacy policy. */
const TOOLS = [process.env.NEXT_PUBLIC_GA_ID && "Google Analytics", process.env.NEXT_PUBLIC_CLARITY_ID && "Microsoft Clarity"].filter(Boolean).join(" and ");

/** Policy and info pages. Wording is a starting draft for the owner to review. */
const PAGES: Record<string, { title: string; body: string[] }> = {
  about: { title: "About us", body: [`${STORE.name}: ${STORE.tagline.toLowerCase()}. ${STORE.description}`, `We bring together ${STORE.categories.slice(0, -1).join(", ").toLowerCase()} and ${STORE.categories[STORE.categories.length - 1].toLowerCase()}, with genuine products from Kohler, Brizo, Delta, Duravit and other leading makers, at MRP with a GST invoice.`, QUOTE_MODE ? "Visit our showroom to see finishes in person, or send us your list online for a quote, with delivery or store pickup." : "Visit our showroom to see finishes in person, or shop online with delivery or store pickup."] },
  shipping: { title: "Delivery & pickup", body: [`Choose store pickup (free), local delivery to nearby PIN codes, or courier anywhere in India. The fee for your PIN code is shown on each product${QUOTE_MODE ? " and confirmed in your quote" : " and at checkout"}.`, "Fragile items such as basins and WCs are packed with extra care. We'll call you before delivery."] },
  returns: { title: "Returns & cancellation", body: [QUOTE_MODE ? "To cancel an order before it leaves our store, call or WhatsApp us." : "You can cancel an order yourself until it leaves our store: open the order in your account and choose Cancel this order. If you paid online, the full amount is refunded to the way you paid.", "[Owner to confirm: return window, condition of goods, who pays return delivery, how refunds are paid and how long they take.]"] },
  privacy: { title: "Privacy policy", body: ["We use your name, phone, email and address only to answer your quote requests and enquiries, deliver what you buy, and contact you about them. We take no payments on this website.", ...(TOOLS ? [`We use ${TOOLS} to see, without your name, which pages are visited and where people get stuck, so we can improve the site.`] : []), "[Owner to confirm with a legal adviser before launch.]"] },
  terms: { title: "Terms of use", body: [QUOTE_MODE ? "Prices shown are MRP inclusive of GST unless a discount is shown. A quote is valid for the time stated on it. Stock shown is updated daily and may change." : "Prices are MRP inclusive of GST unless a discount is shown. Stock shown is updated daily and may change; we'll contact you if an item becomes unavailable after ordering.", "[Owner to confirm with a legal adviser before launch.]"] },
  contact: { title: "Contact us", body: [`Showroom: ${STORE.address}`, `Phone: ${STORE.phone}`, `Email: ${STORE.email}`, `WhatsApp: ${whatsappDisplay()}`].filter((line) => !/\[.*\]/.test(line)) },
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
    <>
    <section className="relative bg-ink text-cream overflow-hidden">
      <Stone glowX={0.8} />
      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-16 md:py-24">
        <p className="rise eyebrow !text-[11px] text-gold mb-6 flex items-center gap-4"><span className="w-10 h-px bg-gold" aria-hidden="true" />{STORE.name}</p>
        <h1 className="rise rise-2 font-display font-normal text-[46px] md:text-[84px] leading-[0.98]"><AccentTitle text={p.title} /></h1>
      </div>
    </section>
    <div className="mx-auto max-w-[720px] px-4 sm:px-8 pt-14">
      {(page === "contact" || page === "about") && <JsonLd data={storeJsonLd()} />}
      {/* Lines still waiting for the owner ("[Owner to confirm …]") are not shown to visitors. */}
      {p.body.filter((t) => !t.startsWith("[")).map((t) => <p key={t} className="mb-5 leading-relaxed">{t}</p>)}
      {page === "contact" && <p className="mb-5"><a href={`https://wa.me/${STORE.whatsapp}`} className="btn">Chat on WhatsApp</a></p>}
    </div>
    </>
  );
}
