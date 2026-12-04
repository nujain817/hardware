import { requireAdmin } from "@/lib/admin-guard";
import { repo } from "@/lib/data/exports";
import { saveCategories } from "../actions";

export default async function CategoriesPage() {
  await requireAdmin();
  const [s, { products }] = await Promise.all([repo.getSettings(), repo.getCatalog()]);
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const menus = [...new Set(Object.values(s.categories).map((c) => c.menu))];
  const cats = Object.keys(s.categories).sort((a, b) => s.categories[a].menu.localeCompare(s.categories[b].menu) || a.localeCompare(b));
  return (
    <form action={saveCategories} className="max-w-[900px] space-y-6">
      <p className="text-muted">Choose which menu each category sits under (type a new name to create a menu), or hide a whole category from the shop.</p>
      <datalist id="menus">{menus.map((m) => <option key={m} value={m} />)}</datalist>
      <div className="divide-y divide-line border-y border-line">
        {cats.map((c) => (
          <div key={c} className="grid grid-cols-[1fr_280px_90px] gap-4 items-center py-3 text-sm">
            <span>{c} <span className="text-muted">({counts.get(c) ?? 0})</span></span>
            <input aria-label={`Menu for ${c}`} name={`menu:${c}`} list="menus" defaultValue={s.categories[c].menu} className="field" />
            <label className="flex gap-2 items-center"><input type="checkbox" name={`hidden:${c}`} defaultChecked={s.categories[c].hidden} /> Hide</label>
          </div>
        ))}
      </div>
      <button className="btn">Save categories</button>
    </form>
  );
}
