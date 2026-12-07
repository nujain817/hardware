import { loadShop } from "@/lib/shop";
import { Listing, type SearchParams } from "@/components/listing";

// Search results are endless copies of other pages, so Google follows their links but doesn't list them.
export const metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [sp, shop] = await Promise.all([searchParams, loadShop()]);
  const q = typeof sp.q === "string" ? sp.q : "";
  return (
    <Listing
      shop={shop}
      title={q ? `“${q}”` : "All products"}
      intro={q ? "Search results across every category." : "Every piece we carry, from every house, in every finish."}
      base="/search"
      sp={sp}
      scope={{}}
      banner={
        <form action="/search" className="flex max-w-[560px] border-b border-[#8a8275] focus-within:border-gold transition-colors">
          <label htmlFor="search-q" className="sr-only">Search</label>
          <input id="search-q" name="q" defaultValue={q} placeholder="Product, code, brand or series" className="flex-1 bg-transparent py-3 text-lg text-cream placeholder:text-[#a39a8c] outline-none" />
          <button className="btn btn-pill !min-h-[40px] !px-5 !text-[11px] self-center">Search</button>
        </form>
      }
    />
  );
}
