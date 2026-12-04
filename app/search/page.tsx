import { loadShop } from "@/lib/shop";
import { Listing, type SearchParams } from "@/components/listing";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [sp, shop] = await Promise.all([searchParams, loadShop()]);
  const q = typeof sp.q === "string" ? sp.q : "";
  return (
    <>
      <form action="/search" className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-10 flex gap-3">
        <label htmlFor="search-q" className="sr-only">Search</label>
        <input id="search-q" name="q" defaultValue={q} placeholder="Product, code, brand or series" className="field max-w-[520px]" />
        <button className="btn">Search</button>
      </form>
      <Listing shop={shop} title={q ? `Results for “${q}”` : "All products"} base="/search" sp={sp} scope={{}} />
    </>
  );
}
