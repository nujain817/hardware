import Link from "next/link";
import { pageMeta, storeJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { EnquiryForm } from "@/components/enquiry-form";
import { Stone } from "@/components/stone";
import { STORE, isPlaceholder, whatsappDisplay } from "@/lib/store-config";
import { getUser } from "@/lib/auth";

export const metadata = pageMeta({
  title: "Contact us: can't find a product?",
  description: "Can't find the bath or kitchen fitting you want? Tell us the piece and we'll source it from Kohler, Brizo, Delta, Duravit and our other brands, with price and availability.",
  path: "/contact",
});

type Props = { searchParams: Promise<{ q?: string; product?: string }> };

export default async function EnquiryPage({ searchParams }: Props) {
  const { q = "", product = "" } = await searchParams;
  const lookingFor = (product || q).slice(0, 200);
  const user = await getUser();
  const prefill = user ? { name: user.name.includes("@") ? "" : user.name, phone: user.phone, email: user.email } : {};
  return (
    <>
      <JsonLd data={storeJsonLd()} />
      <section className="relative bg-ink text-cream overflow-hidden">
        <Stone glowX={0.8} />
        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-16 md:py-24">
          <p className="rise eyebrow !text-[11px] text-gold mb-6 flex items-center gap-4">
            <span className="w-10 h-px bg-gold" aria-hidden="true" />
            <Link href="/" className="link-line text-gold hover:text-cream">Home</Link> <span className="text-taupe">/</span> <span className="text-[#bdb4a6]">Contact us</span>
          </p>
          <h1 className="rise rise-2 font-display font-normal text-[46px] md:text-[84px] leading-[0.98] max-w-[900px]">
            Contact us. <em className="text-gold">We&apos;ll find it.</em>
          </h1>
          <p className="rise rise-3 text-[#e6e0d5] mt-6 max-w-[560px] text-lg leading-relaxed">
            Can&apos;t find the product you want on the site? Many pieces can be ordered from our brands&apos; full ranges. Tell us what you need, add a photo or link if you have one, and we&apos;ll come back with availability and price.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-16 md:pt-20 grid gap-14 lg:grid-cols-[1fr_300px]">
        <div>
          <EnquiryForm lookingFor={lookingFor} source={product ? `Product ${product}` : q ? `Search: ${q}` : "Contact us"} whatsapp={STORE.whatsapp} prefill={prefill} />
        </div>
        <aside className="space-y-8 text-sm">
          {[
            ["1", "Tell us the piece", "A name, code, photo link or even a rough description is enough."],
            ["2", "We check with the brand", "Availability, lead time and best price, usually within a day."],
            ["3", "We call you back", "With the price, delivery cost and timing. Collect from the showroom or have it delivered."],
          ].map(([n, t, d]) => (
            <div key={n} className="flex gap-4">
              <span className="font-display text-3xl text-bronze leading-none">{n}</span>
              <div><p className="eyebrow mb-1.5">{t}</p><p className="text-muted leading-relaxed">{d}</p></div>
            </div>
          ))}
          <div className="border-t border-line pt-6 space-y-2 text-muted">
            <p className="eyebrow text-ink mb-3">Prefer to talk?</p>
            {STORE.whatsapp && <p><a className="underline text-[#1f6f4a]" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener">WhatsApp {whatsappDisplay()}</a></p>}
            {!isPlaceholder(STORE.phone) && <p>Call {STORE.phone}</p>}
            {!isPlaceholder(STORE.email) && <p>{STORE.email}</p>}
            {!isPlaceholder(STORE.address) && <p>Showroom: {STORE.address}</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
