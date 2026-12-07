import { notFound } from "next/navigation";
import { BUY_NOTE } from "@/lib/store-config";
import type { Metadata } from "next";
import { loadShop, type Shop } from "@/lib/shop";
import { prettySub, slugify } from "@/lib/services/catalog";
import { Listing, MENU_INTRO, type SearchParams } from "@/components/listing";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, onlyParams, pageMeta, topBrands } from "@/lib/seo";

type Props = { params: Promise<{ menu: string }>; searchParams: Promise<SearchParams> };

function resolve(shop: Shop, menu: string, sp: SearchParams) {
  const m = shop.menus.find((x) => slugify(x.name) === menu);
  if (!m) return null;
  const sub = typeof sp.sub === "string" && shop.groups.some((g) => g.lead.menu === m.name && g.lead.subCategory === sp.sub) ? sp.sub : undefined;
  const groups = shop.groups.filter((g) => g.lead.menu === m.name && (!sub || g.lead.subCategory === sub));
  return { m, sub, groups };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ menu }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const r = resolve(shop, menu, sp);
  if (!r) return { title: "Not found", robots: { index: false } };
  const { m, sub, groups } = r;
  const brands = topBrands(groups.map((g) => g.lead));
  const n = groups.length.toLocaleString("en-IN");
  const path = sub ? `/c/${menu}?sub=${encodeURIComponent(sub)}` : `/c/${menu}`;
  const meta = sub
    ? pageMeta({
        title: `${prettySub(sub)}${brands ? ` by ${brands}` : ""} | ${m.name}`,
        description: `Shop ${n} ${prettySub(sub).toLowerCase()} pieces${brands ? ` from ${brands}` : ""} online in India. MRP incl. GST, GST invoice, ${BUY_NOTE}.`,
        path,
      })
    : pageMeta({
        title: `${m.name}${brands ? `: ${brands}` : ""} | Buy online in India`,
        description: `${MENU_INTRO[m.name] ?? ""} Shop ${n} pieces${brands ? ` from ${brands}` : ""}. MRP incl. GST, ${BUY_NOTE}.`,
        path,
      });
  // Filtered, sorted or paged copies point Google at the main page and stay out of the index.
  if (!onlyParams(sp, ["sub"])) meta.robots = { index: false, follow: true };
  return meta;
}

export default async function MenuPage({ params, searchParams }: Props) {
  const [{ menu }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const r = resolve(shop, menu, sp);
  if (!r) notFound();
  const { m, sub } = r;
  const crumbs: [string, string][] = [["Home", "/"], [m.name, `/c/${menu}`]];
  if (sub) crumbs.push([prettySub(sub), `/c/${menu}?sub=${encodeURIComponent(sub)}`]);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Listing
        shop={shop}
        title={sub ? prettySub(sub) : m.name}
        intro={sub ? `${prettySub(sub)}, from our ${m.name.toLowerCase()} range.` : undefined}
        base={`/c/${menu}`}
        sp={sp}
        scope={{ menu: m.name }}
      />
    </>
  );
}
