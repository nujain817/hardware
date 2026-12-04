import { loadShop } from "@/lib/shop";
import { Listing, discounted, type SearchParams } from "@/components/listing";

export const metadata = { title: "Offers" };

export default async function OffersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [sp, shop] = await Promise.all([searchParams, loadShop()]);
  return <Listing shop={shop} title="Offers" intro="Pieces with a discount off MRP, for a limited time." base="/offers" sp={sp} scope={{}} pool={discounted(shop)} />;
}
