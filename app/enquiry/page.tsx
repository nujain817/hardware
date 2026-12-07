import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { EnquiryForm } from "@/components/enquiry-form";
import { Stone } from "@/components/stone";
import { STORE, QUOTE_MODE } from "@/lib/store-config";
import { isLive } from "@/lib/data";

export const metadata = pageMeta({
  title: "Product enquiry: can't find a fitting?",
  description: "Can't find the bath or kitchen fitting you want? Tell us the piece and we'll source it from Kohler, Brizo, Delta, Duravit and our other brands, with price and availability.",
  path: "/enquiry",
});

type Props = { searchParams: Promise<{ q?: string; product?: string }> };

export default async function EnquiryPage({ searchParams }: Props) {
  const { q = "", product = "" } = await searchParams;
  const lookingFor = (product || q).slice(0, 200);
  return (
    <>
      <section className="relative bg-cream text-ink overflow-hidden border-b border-line">
        <Stone glowX={0.8} />
        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-16 md:py-24">
          <p className="rise eyebrow !text-[11px] text-bronze mb-6 flex items-center gap-4">
            <span className="w-10 h-px bg-gold" aria-hidden="true" />
            <Link href="/" className="link-line text-bronze hover:text-ink">Home</Link> <span className="text-taupe">/</span> <span className="text-muted">Enquiry</span>
          </p>
          <h1 className="rise rise-2 font-display font-normal uppercase tracking-[0.04em] text-[40px] md:text-[72px] leading-[1] max-w-[860px]">
            Can&apos;t find it? <em className="normal-case text-bronze">We&apos;ll source it.</em>
          </h1>
          <p className="rise rise-3 text-[#3a3a36] mt-6 max-w-[560px] text-lg leading-relaxed">
            Many pieces not listed here can be ordered from our brands&apos; full ranges. Tell us what you need and we&apos;ll come back with availability and price.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-16 md:pt-20 grid gap-14 lg:grid-cols-[1fr_300px]">
        <div>
          <EnquiryForm lookingFor={lookingFor} source={product ? `Product ${product}` : q ? `Search: ${q}` : ""} whatsapp={STORE.whatsapp} />
          {!STORE.whatsapp && !isLive && (
            <p className="text-xs text-muted mt-6 border-t border-line pt-4">Preview: the “Send on WhatsApp” button appears once your WhatsApp number is set (NEXT_PUBLIC_WHATSAPP_NUMBER).</p>
          )}
        </div>
        <aside className="space-y-8 text-sm">
          {[
            ["1", "Tell us the piece", "A name, code, photo link or even a rough description is enough."],
            ["2", "We check with the brand", "Availability, lead time and best price, usually within a day."],
            ["3", "We call you back", QUOTE_MODE ? "With the price, delivery cost and timing. Collect from the showroom or have it delivered." : "Order online, pay on delivery, or collect from the showroom."],
          ].map(([n, t, d]) => (
            <div key={n} className="flex gap-4">
              <span className="font-display text-3xl text-bronze leading-none">{n}</span>
              <div><p className="eyebrow mb-1.5">{t}</p><p className="text-muted leading-relaxed">{d}</p></div>
            </div>
          ))}
          {STORE.phone && !STORE.phone.startsWith("[") && (
            <p className="border-t border-line pt-6 text-muted">Prefer to talk? Call {STORE.phone}{STORE.whatsapp ? <> or <a className="underline" href={`https://wa.me/${STORE.whatsapp}`}>WhatsApp us</a></> : null}.</p>
          )}
        </aside>
      </div>
    </>
  );
}
