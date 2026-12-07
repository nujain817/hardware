import { loadShop } from "@/lib/shop";
import { Listing, discounted, type SearchParams } from "@/components/listing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Offers on Premium Fittings & Sanitaryware",
  description: "Limited-time discounts off MRP on showers, basin mixers, sanitaryware and kitchen fittings from Kohler, Brizo, Delta and more. GST invoice, cash on delivery.",
  path: "/offers",
});

export default async function OffersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [sp, shop] = await Promise.all([searchParams, loadShop()]);
  return <Listing shop={shop} title="Offers" intro="Pieces with a discount off MRP, for a limited time." base="/offers" sp={sp} scope={{}} pool={discounted(shop)} />;
}
