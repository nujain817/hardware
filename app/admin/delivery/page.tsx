import { requireAdmin } from "@/lib/admin-guard";
import { repo } from "@/lib/data/exports";
import { saveDelivery, saveProductFee } from "../actions";

export default async function DeliveryPage() {
  await requireAdmin();
  const s = await repo.getSettings();
  const d = s.delivery;
  const cats = Object.keys(s.categories).sort();
  return (
    <div className="max-w-[900px] space-y-12">
      <form action={saveDelivery} className="space-y-8">
        <p className="text-muted">Fees are per item, in rupees. Store pickup is always free. A product fee overrides its category, and a category fee overrides the default.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm">Default local fee<input name="defaultLocal" type="number" min="0" defaultValue={d.defaultFee.local} className="field mt-1" /></label>
          <label className="text-sm">Default courier fee<input name="defaultCourier" type="number" min="0" defaultValue={d.defaultFee.courier} className="field mt-1" /></label>
          <label className="text-sm">Free delivery on orders above (0 = off)<input name="freeAbove" type="number" min="0" defaultValue={d.freeAbove} className="field mt-1" /></label>
        </div>
        <label className="flex gap-2 items-center text-sm"><input type="checkbox" name="courierEnabled" defaultChecked={d.courierEnabled} /> Offer courier delivery across India</label>
        <label className="block text-sm">PIN codes for local delivery (any separator)
          <textarea name="localPins" rows={3} defaultValue={d.localPins.join(", ")} className="field mt-1" placeholder="e.g. 400001, 400002" />
        </label>
        {d.localPins.length === 0 && <p className="text-sm text-sale">No local PIN codes yet, so local delivery isn&apos;t offered to anyone.</p>}
        <details>
          <summary className="eyebrow cursor-pointer">Fees by category</summary>
          <p className="text-sm text-muted my-3">Leave both empty to use the default.</p>
          <div className="space-y-2">
            {cats.map((c) => (
              <div key={c} className="grid grid-cols-[1fr_120px_120px] gap-3 items-center text-sm">
                <span>{c}</span>
                <input aria-label={`${c} local fee`} name={`cat-local:${c}`} type="number" min="0" defaultValue={d.categoryFees[c]?.local ?? ""} placeholder="Local" className="field" />
                <input aria-label={`${c} courier fee`} name={`cat-courier:${c}`} type="number" min="0" defaultValue={d.categoryFees[c]?.courier ?? ""} placeholder="Courier" className="field" />
              </div>
            ))}
          </div>
        </details>
        <button className="btn">Save delivery settings</button>
      </form>

      <section>
        <h2 className="eyebrow mb-4">Fees for single products</h2>
        <form action={saveProductFee} className="flex flex-wrap gap-3 items-end mb-6">
          <label className="text-sm">Product code<input name="code" required className="field mt-1" /></label>
          <label className="text-sm">Local<input name="local" type="number" min="0" required className="field mt-1 !w-28" /></label>
          <label className="text-sm">Courier<input name="courier" type="number" min="0" required className="field mt-1 !w-28" /></label>
          <button className="btn btn-outline">Save</button>
        </form>
        <ul className="text-sm divide-y divide-line">
          {Object.entries(d.productFees).map(([code, f]) => (
            <li key={code} className="py-2 flex justify-between">
              <span>{code}: local ₹{f.local}, courier ₹{f.courier}</span>
              <form action={saveProductFee}><input type="hidden" name="code" value={code} /><input type="hidden" name="delete" value="1" /><button className="underline text-sale">Remove</button></form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
