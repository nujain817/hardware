import { notFound } from "next/navigation";
import { BUY_NOTE } from "@/lib/store-config";
import type { Metadata } from "next";
import { loadShop } from "@/lib/shop";
import { FINISH_SWATCH, slugify } from "@/lib/services/catalog";
import { Listing, type SearchParams } from "@/components/listing";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, onlyParams, pageMeta, topBrands } from "@/lib/seo";

type Props = { params: Promise<{ family: string }>; searchParams: Promise<SearchParams> };

const nameOf = (family: string) => Object.keys(FINISH_SWATCH).find((f) => slugify(f) === family);
const label = (name: string) => (name === "Black" ? "Matte Black" : name);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ family }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const name = nameOf(family);
  if (!name) return { title: "Not found", robots: { index: false } };
  const pool = shop.groups.filter((g) => g.variants.some((v) => v.finishFamily === name));
  const brands = topBrands(pool.map((g) => g.lead));
  const meta = pageMeta({
    title: `${label(name)} Fittings${brands ? `: ${brands}` : ""}`,
    description: `${pool.length.toLocaleString("en-IN")} ${label(name).toLowerCase()} showers, basin mixers, kitchen faucets and accessories${brands ? ` from ${brands}` : ""}, so a whole room can match. MRP incl. GST, ${BUY_NOTE}.`,
    path: `/finish/${family}`,
  });
  if (!onlyParams(sp, [])) meta.robots = { index: false, follow: true };
  return meta;
}

export default async function FinishPage({ params, searchParams }: Props) {
  const [{ family }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const name = nameOf(family);
  if (!name) notFound();
  const pool = shop.groups.filter((g) => g.variants.some((v) => v.finishFamily === name));
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], [`${label(name)} finish`, `/finish/${family}`]])} />
      <Listing
        shop={shop}
        title={label(name)}
        intro={`Everything we carry in ${name.toLowerCase()} finishes, so a whole room can match.`}
        base={`/finish/${family}`}
        sp={sp}
        scope={{}}
        pool={pool}
        featureFinish={name}
      />
    </>
  );
}
