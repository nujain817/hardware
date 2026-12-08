import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Stone } from "@/components/stone";
import { TradeForm } from "@/components/trade-form";
import { currentAccount } from "@/lib/accounts";

export const metadata = pageMeta({
  title: "Trade accounts for architects, designers and builders",
  description: "Architects, interior designers, builders and contractors: apply for a trade account and see trade prices on every product when you sign in.",
  path: "/trade",
});

export default async function TradePage() {
  const { user, account } = await currentAccount();
  const t = account?.trade;
  return (
    <>
      <section className="relative bg-ink text-cream overflow-hidden">
        <Stone glowX={0.8} />
        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-8 py-16 md:py-24">
          <p className="rise eyebrow !text-[11px] text-gold mb-6 flex items-center gap-4">
            <span className="w-10 h-px bg-gold" aria-hidden="true" />
            <Link href="/" className="link-line text-gold hover:text-cream">Home</Link> <span className="text-taupe">/</span> <span className="text-[#bdb4a6]">Trade</span>
          </p>
          <h1 className="rise rise-2 font-display font-normal text-[46px] md:text-[84px] leading-[0.98] max-w-[900px]">
            For the trade. <em className="text-gold">Better prices, every project.</em>
          </h1>
          <p className="rise rise-3 text-[#e6e0d5] mt-6 max-w-[600px] text-lg leading-relaxed">
            Architects, interior designers, builders and contractors: open a trade account and see your trade price on every product when you sign in. Save a list for each project and send it for a quote in one go.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1100px] px-4 sm:px-8 pt-16 md:pt-20 grid gap-14 lg:grid-cols-[1fr_300px]">
        <div>
          {!user ? (
            <div className="bg-sand border border-line p-8">
              <p className="font-display text-3xl mb-3">Start with an account</p>
              <p className="text-muted mb-6">Create a free account (or sign in), then fill in a short form about your firm. We approve trade accounts within one working day.</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/login?mode=signup&next=/trade" className="btn">Create an account</Link>
                <Link href="/login?next=/trade" className="btn btn-outline">Sign in</Link>
              </div>
            </div>
          ) : t?.status === "approved" ? (
            <div role="status" className="bg-sand border border-line p-8">
              <p className="eyebrow text-bronze mb-3">Trade account approved</p>
              <p className="font-display text-3xl mb-3">{t.company}: {t.discount}% off MRP</p>
              <p className="text-muted mb-6">Every price you see while signed in is already your trade price.</p>
              <Link href="/" className="btn">Browse products</Link>
            </div>
          ) : t?.status === "pending" ? (
            <div role="status" className="bg-sand border border-line p-8">
              <p className="eyebrow text-bronze mb-3">Application received</p>
              <p className="font-display text-3xl mb-3">We&apos;re checking {t.company}</p>
              <p className="text-muted">We usually approve trade accounts within one working day. You&apos;ll see trade prices as soon as it&apos;s done.</p>
            </div>
          ) : (
            <>
              {t?.status === "rejected" && <p className="text-sm text-muted mb-6 border border-line bg-white p-4">We couldn&apos;t approve your last application. Send it again with more details, or WhatsApp us.</p>}
              <TradeForm prefill={{ name: account?.name || (user.name.includes("@") ? "" : user.name), phone: account?.phone || user.phone || "" }} />
            </>
          )}
        </div>
        <aside className="space-y-8 text-sm">
          {[
            ["1", "Apply", "Tell us about your firm. It takes a minute."],
            ["2", "We approve", "Usually within one working day, with your trade discount."],
            ["3", "See trade prices", "Signed in, every product shows your price. Save project lists and send them for a quote."],
          ].map(([n, title, d]) => (
            <div key={n} className="flex gap-4">
              <span className="font-display text-3xl text-bronze leading-none">{n}</span>
              <div><p className="eyebrow mb-1.5">{title}</p><p className="text-muted leading-relaxed">{d}</p></div>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
