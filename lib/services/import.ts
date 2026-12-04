/**
 * Turns the morning Products Excel into store data, and compares it with what the
 * store has now so the admin can preview a daily upload before applying it.
 */
import type { Product, StockMap } from "../types.ts";
import { slugify } from "./catalog.ts";

export const MENU: Record<string, string> = {
  Showering: "Showers",
  "Tub & Shower": "Showers",
  "Steam Generator": "Showers",
  "Shower Seat": "Showers",
  "Lav Faucets": "Basin Faucets",
  Sanitaryware: "Sanitaryware",
  "WC Connector": "Sanitaryware",
  "Stone Basins": "Sanitaryware",
  "Fittings & Allied": "Fittings & Drains",
  "Kitchen Faucets": "Kitchen",
  "Kitchen Sink": "Kitchen",
  "Bath Tub": "Bath Tubs, Vanities & Accessories",
  Vanity: "Bath Tubs, Vanities & Accessories",
  Mirror: "Bath Tubs, Vanities & Accessories",
  Accessories: "Bath Tubs, Vanities & Accessories",
  Hardware: "Bath Tubs, Vanities & Accessories",
  Tiles: "Tiles & Surfaces",
  "Porcelain Slabs": "Tiles & Surfaces",
  "Marble Slab": "Tiles & Surfaces",
  Spares: "Spares & Utilities",
  "Stainless Steel Water Tank": "Spares & Utilities",
  "Heat Pump": "Spares & Utilities",
};

const FAMILIES: [string, string[]][] = [
  ["Not applicable", ["not applicable"]],
  ["Rose Gold", ["rose gold"]],
  ["Gold", ["gold"]],
  ["Bronze", ["bronze"]],
  ["Brass", ["brass"]],
  ["Copper", ["copper"]],
  ["Nickel", ["nickel"]],
  ["Black", ["black", "onyx"]],
  ["Stainless Steel", ["stainless", "steel"]],
  ["Chrome", ["chrome"]],
  ["White", ["white", "ivory", "cashmere", "beige"]],
  ["Grey", ["grey", "silver"]],
];
const WORD_FIX: Record<string, string> = { Bhrushed: "Brushed", Matt: "Matte", Amari: "" };

const titleCase = (s: string) => s.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());

/** "BRD- Bhrushed Rose Gold" → code BRD, name "Brushed Rose Gold", family "Rose Gold". */
export function parseFinish(raw: string): { code: string | null; name: string; family: string } {
  const text = (raw ?? "").trim();
  const m = /^([A-Z]{2,6})\s*-\s*(.+)$/.exec(text);
  let name = (m ? m[2] : text)
    .split(/\s+/)
    .map((w) => WORD_FIX[w] ?? w)
    .join(" ")
    .trim();
  if (name === name.toUpperCase() || name === name.toLowerCase()) name = titleCase(name);
  name = name.replace(/\s*BRZ$/, "").replace(/\s+\d+$/, "");
  if (name === "Chrome") name = "Polished Chrome";
  const low = name.toLowerCase();
  const family =
    name.includes("&") || name.includes("/")
      ? "Mixed finish"
      : (FAMILIES.find(([, kws]) => kws.some((k) => low.includes(k)))?.[0] ?? "Other");
  return { code: m ? m[1] : null, name, family };
}

function tierOf(notes: string): Product["tier"] {
  const t = (notes ?? "").replace(/<[^>]+>/g, "").toLowerCase();
  for (const w of ["Luxury", "Premium", "Popular"] as const) if (t.includes(w.toLowerCase())) return w;
  return null;
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const str = (v: unknown) => (v == null ? "" : String(v)).trim();
const bool = (v: unknown) => v === true || /^(true|yes|1)$/i.test(str(v));

export const REQUIRED_COLUMNS = [
  "Product Code",
  "Description",
  "Brand",
  "Type",
  "Color",
  "Category",
  "Sub Category",
  "Series",
  "MRP",
  "GST %",
  "Fresh Stock",
  "On Hold Qty",
  "Damage Stock",
  "Fragile",
  "Must Order",
  "Notes",
  "Created At",
] as const;

/** Rows as objects keyed by header → products + Excel stock. Internal columns are dropped here. */
export function rowsToCatalog(rows: Record<string, unknown>[]): { products: Product[]; stock: StockMap } {
  const products: Product[] = [];
  const stock: StockMap = {};
  for (const r of rows) {
    const code = str(r["Product Code"]);
    if (!code) continue;
    const f = parseFinish(str(r["Color"]));
    let series: string | null = str(r["Series"]);
    if (["", "generic", "others", "spares"].includes(series.toLowerCase())) series = null;
    const must = str(r["Must Order"]);
    const category = str(r["Category"]);
    products.push({
      code,
      name: str(r["Description"]).replace(/\s+/g, " "),
      brand: str(r["Brand"]),
      menu: MENU[category] ?? "Spares & Utilities",
      category,
      subCategory: str(r["Sub Category"]),
      series,
      type: str(r["Type"]),
      finish: f.name,
      finishCode: f.code,
      finishFamily: f.family,
      mrp: num(r["MRP"]),
      gstPercent: num(r["GST %"]) || 18,
      tier: tierOf(str(r["Notes"])),
      fragile: bool(r["Fragile"]),
      alsoNeeds: must && must !== "NA" ? must.split(/\s+or\s+/i).map((c) => c.trim()) : [],
      createdAt: str(r["Created At"]),
      group: "",
      slug: "",
    });
    stock[code] = Math.max(0, num(r["Fresh Stock"]) - num(r["On Hold Qty"]) - num(r["Damage Stock"]));
  }
  // One page per item: same brand + series + name, and every finish different.
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const k = `${p.brand}|${p.series}|${p.name.toLowerCase()}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  for (const g of groups.values()) {
    const finishes = g.map((p) => p.finish);
    const shared = g.length > 1 && new Set(finishes).size === finishes.length;
    for (const p of g) {
      p.group = shared ? slugify(`${p.brand}-${p.name}`) : slugify(`${p.brand}-${p.code}`);
      p.slug = slugify(`${p.name}-${p.code}`);
    }
  }
  return { products, stock };
}

/** Reads the first sheet of an .xlsx file. Throws a readable error when columns are missing. */
export async function parseWorkbook(data: ArrayBuffer): Promise<Record<string, unknown>[]> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("The file has no sheets.");
  const headers: string[] = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => {
    headers[col] = str(cell.value);
  });
  const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(", ")}`);
  const rows: Record<string, unknown>[] = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const o: Record<string, unknown> = {};
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      const v = cell.value;
      const key = headers[col];
      if (!key) return;
      o[key] = v && typeof v === "object" && "result" in v ? (v as { result: unknown }).result : v instanceof Date ? v.toLocaleDateString("en-US") : v;
    });
    rows.push(o);
  });
  return rows;
}

export type ImportDiff = {
  added: Product[];
  removed: Product[];
  stockChanged: { code: string; name: string; from: number; to: number }[];
  priceChanged: { code: string; name: string; from: number; to: number }[];
  unchanged: number;
};

export function diffCatalog(
  current: { products: Product[]; stock: StockMap; hiddenCodes: string[] },
  next: { products: Product[]; stock: StockMap },
): ImportDiff {
  const hidden = new Set(current.hiddenCodes);
  const now = new Map(current.products.filter((p) => !hidden.has(p.code)).map((p) => [p.code, p]));
  const incoming = new Map(next.products.map((p) => [p.code, p]));
  const diff: ImportDiff = { added: [], removed: [], stockChanged: [], priceChanged: [], unchanged: 0 };
  for (const p of next.products) {
    const old = now.get(p.code);
    if (!old) {
      diff.added.push(p);
      continue;
    }
    let changed = false;
    const a = current.stock[p.code] ?? 0;
    const b = next.stock[p.code] ?? 0;
    if (a !== b) {
      diff.stockChanged.push({ code: p.code, name: p.name, from: a, to: b });
      changed = true;
    }
    if (old.mrp !== p.mrp) {
      diff.priceChanged.push({ code: p.code, name: p.name, from: old.mrp, to: p.mrp });
      changed = true;
    }
    if (!changed) diff.unchanged++;
  }
  for (const p of now.values()) if (!incoming.has(p.code)) diff.removed.push(p);
  return diff;
}

/**
 * Applies a daily upload: incoming products replace the catalog, products missing
 * from the file stay stored (old orders need them) but are hidden from the shop.
 */
export function mergeCatalog(
  current: { products: Product[]; hiddenCodes: string[] },
  next: { products: Product[]; stock: StockMap },
): { products: Product[]; stock: StockMap; hiddenCodes: string[] } {
  const incoming = new Set(next.products.map((p) => p.code));
  const kept = current.products.filter((p) => !incoming.has(p.code));
  return {
    products: [...next.products, ...kept],
    stock: next.stock,
    hiddenCodes: kept.map((p) => p.code),
  };
}
