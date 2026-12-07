import type { Product, Settings, StockMap } from "../types.ts";
import { matchesPrepared, prepareQuery, relevance } from "./search.ts";

export type ProductGroup = {
  id: string;
  /** The variant shown first (first in stock, else first). */
  lead: Product;
  variants: Product[];
};

/** Products the shop shows: not removed in a daily upload, and in a category that isn't switched off. */
export function visibleProducts(all: Product[], s: Settings): Product[] {
  const hidden = new Set(s.hiddenCodes);
  return all
    .filter((p) => !hidden.has(p.code) && !s.categories[p.category]?.hidden)
    .map((p) => {
      const menu = s.categories[p.category]?.menu;
      return menu && menu !== p.menu ? { ...p, menu } : p;
    });
}

/** One product page per group; finishes of the same item are variants. */
export function groupProducts(products: Product[], stock: StockMap): ProductGroup[] {
  const map = new Map<string, Product[]>();
  for (const p of products) {
    const list = map.get(p.group);
    if (list) list.push(p);
    else map.set(p.group, [p]);
  }
  return [...map.entries()].map(([id, variants]) => ({
    id,
    variants,
    lead: variants.find((v) => (stock[v.code] ?? 0) > 0) ?? variants[0],
  }));
}

export type Filters = {
  q?: string;
  menu?: string;
  sub?: string;
  brand?: string[];
  finish?: string[];
  tier?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: "featured" | "price-asc" | "price-desc" | "newest" | "name";
};

/** The fixed spelling of a search, e.g. "toilet" for "tiolet", or undefined when nothing was fixed. */
export function spellingFix(q: string | undefined, groups: ProductGroup[]): string | undefined {
  return q ? prepareQuery(q, productsOf(groups)).correctedText : undefined;
}

const productsCache = new WeakMap<ProductGroup[], Product[]>();
function productsOf(groups: ProductGroup[]): Product[] {
  let p = productsCache.get(groups);
  if (!p) productsCache.set(groups, (p = groups.flatMap((g) => g.variants)));
  return p;
}

/** dd/mm/yyyy or m/d/yyyy strings from the sheet → sortable number. Unknown → 0. */
function dateKey(s: string): number {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s ?? "");
  return m ? Number(m[3]) * 10000 + Number(m[1]) * 100 + Number(m[2]) : 0;
}

export function filterGroups(
  groups: ProductGroup[],
  f: Filters,
  stock: StockMap,
  priceOf: (p: Product) => number,
): ProductGroup[] {
  const tierRank = { Luxury: 0, Premium: 1, Popular: 2 } as const;
  const pq = f.q ? prepareQuery(f.q, productsOf(groups)) : null;
  const out = groups.filter((g) => {
    const p = g.lead;
    if (f.menu && p.menu !== f.menu) return false;
    if (f.sub && p.subCategory !== f.sub) return false;
    if (f.brand?.length && !f.brand.includes(p.brand)) return false;
    if (f.tier?.length && !(p.tier && f.tier.includes(p.tier))) return false;
    if (f.finish?.length && !g.variants.some((v) => f.finish!.includes(v.finishFamily))) return false;
    const price = priceOf(p);
    if (f.min != null && price < f.min) return false;
    if (f.max != null && price > f.max) return false;
    if (f.inStock && !g.variants.some((v) => (stock[v.code] ?? 0) > 0)) return false;
    if (pq && !g.variants.some((v) => matchesPrepared(v, pq))) return false;
    return true;
  });
  const by = f.sort ?? "featured";
  const cmp: Record<string, (a: ProductGroup, b: ProductGroup) => number> = {
    featured: (a, b) =>
      (tierRank[a.lead.tier ?? "Popular"] ?? 3) - (tierRank[b.lead.tier ?? "Popular"] ?? 3) ||
      Number((stock[b.lead.code] ?? 0) > 0) - Number((stock[a.lead.code] ?? 0) > 0) ||
      priceOf(b.lead) - priceOf(a.lead),
    "price-asc": (a, b) => priceOf(a.lead) - priceOf(b.lead),
    "price-desc": (a, b) => priceOf(b.lead) - priceOf(a.lead),
    newest: (a, b) => dateKey(b.lead.createdAt) - dateKey(a.lead.createdAt),
    name: (a, b) => a.lead.name.localeCompare(b.lead.name),
  };
  const order = cmp[by] ?? cmp.featured;
  // A search with the default order puts the best matches first.
  if (pq && by === "featured") {
    const score = new Map(out.map((g) => [g.id, Math.max(...g.variants.map((v) => relevance(v, pq)))]));
    return out.sort((a, b) => score.get(b.id)! - score.get(a.id)! || order(a, b));
  }
  return out.sort(order);
}

export type Facet = { value: string; count: number };

export function facets(groups: ProductGroup[]) {
  const count = (pick: (g: ProductGroup) => string[]) => {
    const m = new Map<string, number>();
    for (const g of groups) for (const v of new Set(pick(g))) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
  };
  return {
    brand: count((g) => [g.lead.brand]),
    finish: count((g) => g.variants.map((v) => v.finishFamily).filter((f) => f !== "Not applicable")),
    sub: count((g) => [g.lead.subCategory]),
    tier: count((g) => (g.lead.tier ? [g.lead.tier] : [])),
  };
}

/** Readable product name: the sheet has some names in capitals. */
export function displayName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\b(Mm|Cm|Wc|Hs|Sh|Mf|Ss)\b/g, (w) => w.toUpperCase());
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Brands that are not real makers, so they stay out of URLs and page titles. */
const NOT_A_BRAND = new Set(["general", "misc-local", "misc", "local"]);

export function isRealBrand(brand: string): boolean {
  return !NOT_A_BRAND.has(slugify(brand));
}

/**
 * Short, readable product URL: brand, the first words of the name (cut at a word, about 60
 * characters) and the product code. "kohler-anthem-recessed-mech-th-control-26347in-9-cp".
 * Some names in the sheet are whole spec sheets, so the cut keeps URLs tidy.
 */
export function productSlug(p: Pick<Product, "brand" | "name" | "code">): string {
  const brand = isRealBrand(p.brand) ? slugify(p.brand) : "";
  const code = slugify(p.code);
  let name = slugify(p.name);
  if (code && name.endsWith(code)) name = name.slice(0, -code.length).replace(/-$/, "");
  if (brand && (name === brand || name.startsWith(`${brand}-`))) name = name.slice(brand.length + 1);
  if (name.length > 60) name = name.slice(0, 61).replace(/-[^-]*$/, "");
  return [brand, name, code].filter(Boolean).join("-");
}

/** Gives every product its short URL, unique across the catalogue. `legacy` maps old URLs to new ones. */
export function withSlugs(products: Product[]): { products: Product[]; legacy: Map<string, string> } {
  const seen = new Map<string, number>();
  const legacy = new Map<string, string>();
  const out = products.map((p) => {
    let slug = productSlug(p);
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    if (n > 0) slug = `${slug}-${n + 1}`;
    // The first version of the site used name + code; keep those links working.
    for (const old of [p.slug, slugify(`${p.name}-${p.code}`)]) if (old && old !== slug && !legacy.has(old)) legacy.set(old, slug);
    return p.slug === slug ? p : { ...p, slug };
  });
  return { products: out, legacy };
}

/** Finish family → swatch colour for the finish picker. */
export const FINISH_SWATCH: Record<string, string> = {
  Chrome: "linear-gradient(135deg,#8E959B,#E3E6E8 55%,#9AA1A7)",
  Black: "#2B2A28",
  Gold: "linear-gradient(135deg,#8E6B2E,#D8B66A 55%,#9C7836)",
  "Rose Gold": "linear-gradient(135deg,#8A5A4A,#D2A08C 55%,#946553)",
  Bronze: "linear-gradient(135deg,#4A3523,#8C6B47 55%,#5A4029)",
  Brass: "linear-gradient(135deg,#7A6232,#C2A35E 55%,#836A37)",
  Copper: "linear-gradient(135deg,#7A3E22,#C27A52 55%,#84472A)",
  Nickel: "linear-gradient(135deg,#7C7870,#CFCAC0 55%,#87837A)",
  "Stainless Steel": "linear-gradient(135deg,#7E8286,#C9CCCF 55%,#888C90)",
  White: "#FBFAF7",
  Grey: "#8D8F91",
  "Mixed finish": "linear-gradient(135deg,#2B2A28 50%,#D8B66A 50%)",
  Other: "#CFC6B8",
  "Not applicable": "#E2D9CB",
};

const SUB_WORDS: [RegExp, string][] = [
  [/\bHS\b/g, "Hand shower"],
  [/\bSH\b/g, "Showerhead"],
  [/\bT&S\b/g, "tub & shower"],
  [/\bWM\b/g, "wall-mount"],
  [/\bDM\b/g, "deck-mount"],
  [/\b1H\b/g, "single-hole"],
  [/\b2H\b/g, "two-hole"],
  [/\b1F\b/g, "1-function"],
  [/\bLav\b/g, "basin"],
  [/\bWC\b/g, "WC"],
  [/\bRect\.?/g, "rectangular"],
  [/\bw\b/g, "with"],
  [/\bJaccuzi\b/g, "Jacuzzi"],
  [/\bBidget\b/g, "Bidet"],
  [/\bValue\b/g, "Valve"],
];

/** Reader-friendly sub-category label ("SH - 1F Round" → "Showerhead, 1-function round"). Display only. */
export function prettySub(s: string): string {
  let out = s;
  for (const [re, w] of SUB_WORDS) out = out.replace(re, w);
  out = out.replace(/\s+-\s+/g, ", ").replace(/\s+/g, " ").trim();
  out = out.charAt(0).toUpperCase() + out.slice(1);
  // Lower-case words after the first, except proper names and acronyms.
  return out.replace(/(?<=[\s-])([A-Z][A-Za-z]*)/g, (w) => (/^[A-Z]+$|^(Sensori|HydraChoice|Katalyst|ShieldSpray)$/.test(w) ? w : w.toLowerCase()));
}
