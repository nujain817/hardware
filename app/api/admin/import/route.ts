import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getUser, isAdmin } from "@/lib/auth";
import { repo } from "@/lib/data";
import { diffCatalog, mergeCatalog, MENU, parseWorkbook, rowsToCatalog } from "@/lib/services/import";

const MAX_BYTES = 15 * 1024 * 1024;

/** Daily Excel upload. mode=preview returns what would change; mode=apply saves it. */
export async function POST(req: Request) {
  if (!isAdmin(await getUser())) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const mode = new URL(req.url).searchParams.get("mode") === "apply" ? "apply" : "preview";
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an Excel file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That file is too large." }, { status: 413 });

  let next;
  try {
    next = rowsToCatalog(await parseWorkbook(await file.arrayBuffer()));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't read that file." }, { status: 422 });
  }
  if (!next.products.length) return NextResponse.json({ error: "No products found in the file." }, { status: 422 });

  const [current, settings] = await Promise.all([repo.getCatalog(), repo.getSettings()]);
  const diff = diffCatalog({ ...current, hiddenCodes: settings.hiddenCodes }, next);
  const summary = {
    total: next.products.length,
    added: diff.added.map((p) => ({ code: p.code, name: p.name })),
    removed: diff.removed.map((p) => ({ code: p.code, name: p.name })),
    stockChanged: diff.stockChanged,
    priceChanged: diff.priceChanged,
    unchanged: diff.unchanged,
  };
  if (mode === "preview") return NextResponse.json(summary);

  const merged = mergeCatalog({ products: current.products, hiddenCodes: settings.hiddenCodes }, next);
  await repo.saveCatalog(merged.products, merged.stock);
  settings.hiddenCodes = merged.hiddenCodes;
  for (const p of next.products) settings.categories[p.category] ??= { menu: MENU[p.category] ?? p.menu, hidden: false };
  await repo.saveSettings(settings);
  revalidatePath("/", "layout");
  return NextResponse.json(summary);
}
