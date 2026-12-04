import { notFound } from "next/navigation";
import { loadShop } from "@/lib/shop";
import { FINISH_SWATCH, slugify } from "@/lib/services/catalog";
import { Listing, type SearchParams } from "@/components/listing";

type Props = { params: Promise<{ family: string }>; searchParams: Promise<SearchParams> };

export default async function FinishPage({ params, searchParams }: Props) {
  const [{ family }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const name = Object.keys(FINISH_SWATCH).find((f) => slugify(f) === family);
  if (!name) notFound();
  const pool = shop.groups.filter((g) => g.variants.some((v) => v.finishFamily === name));
  return (
    <Listing
      shop={shop}
      title={name === "Black" ? "Matte Black" : name}
      intro={`Everything we carry in ${name.toLowerCase()} finishes, so a whole room can match.`}
      base={`/finish/${family}`}
      sp={sp}
      scope={{}}
      pool={pool}
    />
  );
}
