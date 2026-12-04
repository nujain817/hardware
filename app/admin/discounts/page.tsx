import { requireAdmin } from "@/lib/admin-guard";
import { repo } from "@/lib/data/exports";
import { addDiscount, toggleDiscount } from "../actions";

export default async function DiscountsPage() {
  await requireAdmin();
  const [s, { products }] = await Promise.all([repo.getSettings(), repo.getCatalog()]);
  const brands = [...new Set(products.map((p) => p.brand))].sort();
  const categories = Object.keys(s.categories).sort();
  return (
    <div className="max-w-[900px] space-y-10">
      <p className="text-muted">A discount on a single product beats a category or brand discount. Otherwise the biggest saving applies. The shop shows the MRP crossed out next to the sale price.</p>
      <form action={addDiscount} className="grid gap-3 sm:grid-cols-[150px_1fr_130px_110px_auto] items-end bg-sand p-5 border border-line">
        <label className="text-sm">Applies to
          <select name="scope" className="field mt-1"><option value="product">Product code</option><option value="category">Category</option><option value="brand">Brand</option></select>
        </label>
        <label className="text-sm">Product code, category or brand
          <input name="target" list="targets" required className="field mt-1" placeholder="e.g. U4996, Showering, Kohler" />
          <datalist id="targets">{[...categories, ...brands].map((t) => <option key={t} value={t} />)}</datalist>
        </label>
        <label className="text-sm">Type
          <select name="kind" className="field mt-1"><option value="percent">% off</option><option value="amount">₹ off</option></select>
        </label>
        <label className="text-sm">Amount<input name="value" type="number" min="1" step="1" required className="field mt-1" /></label>
        <button className="btn">Add</button>
      </form>
      {s.discounts.length === 0 ? <p className="text-muted">No discounts yet.</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {s.discounts.map((d) => (
            <li key={d.id} className="py-4 flex flex-wrap justify-between gap-4 items-center">
              <span className={d.active ? "" : "text-muted line-through"}>
                {d.kind === "percent" ? `${d.value}% off` : `₹${d.value} off`} · {d.scope} <b>{d.target}</b>
              </span>
              <span className="flex gap-4">
                <form action={toggleDiscount}><input type="hidden" name="id" value={d.id} /><button className="text-sm underline">{d.active ? "Pause" : "Resume"}</button></form>
                <form action={toggleDiscount}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="delete" value="1" /><button className="text-sm underline text-sale">Delete</button></form>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
