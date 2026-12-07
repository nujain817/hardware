import type { Product } from "../types.ts";

/**
 * Search that understands how people in India describe bathroom products, the short forms in
 * the product sheet (WM, HS, 1H, Lav), plurals and small spelling mistakes.
 *
 * Both the product text and what the customer types go through the same steps, so
 * "commode", "WC" and "toilet" all become the same word, as do "tap", "faucet" and "mixer".
 */

/** Phrases first (longest first), so "wash basin" becomes one word before single words are mapped. */
const PHRASES: [RegExp, string][] = (
  [
    ["water closet", "toilet"],
    ["western toilet", "toilet"],
    ["indian toilet", "toilet"],
    ["toilet paper holder", "paperholder"],
    ["toilet roll holder", "paperholder"],
    ["toilet tissue holder", "paperholder"],
    ["toilet seat", "seatcover"],
    ["seat cover", "seatcover"],
    ["wash basin", "basin"],
    ["hand wash basin", "basin"],
    ["hand shower", "handshower"],
    ["hand held shower", "handshower"],
    ["shower head", "showerhead"],
    ["overhead shower", "showerhead"],
    ["rain shower", "showerhead"],
    ["shower arm", "showerarm"],
    ["health faucet", "healthfaucet"],
    ["jet spray", "healthfaucet"],
    ["bidet spray", "healthfaucet"],
    ["muslim shower", "healthfaucet"],
    ["pillar cock", "faucet"],
    ["pillar tap", "faucet"],
    ["bib cock", "bibtap"],
    ["bib tap", "bibtap"],
    ["angle cock", "anglevalve"],
    ["angle valve", "anglevalve"],
    ["stop cock", "anglevalve"],
    ["towel rod", "towelbar"],
    ["towel rail", "towelbar"],
    ["towel bar", "towelbar"],
    ["towel ring", "towelring"],
    ["soap dish", "soapdish"],
    ["soap dispenser", "soapdish"],
    ["soap holder", "soapdish"],
    ["paper holder", "paperholder"],
    ["tissue holder", "paperholder"],
    ["robe hook", "hook"],
    ["cloth hook", "hook"],
    ["floor drain", "floordrain"],
    ["floor trap", "floordrain"],
    ["nahani trap", "floordrain"],
    ["bottle trap", "bottletrap"],
    ["flush tank", "cistern"],
    ["flushing cistern", "cistern"],
    ["concealed tank", "cistern"],
    ["bath tub", "bathtub"],
    ["water heater", "heatpump"],
    ["heat pump", "heatpump"],
    ["water tank", "watertank"],
    ["steam bath", "steam"],
    ["kitchen sink", "kitchensink"],
    ["single handle", "singlehandle"],
    ["single lever", "singlehandle"],
    ["two handle", "twohandle"],
    ["wall mounted", "wallmount"],
    ["wall mount", "wallmount"],
    ["wall hung", "wallmount"],
    ["deck mounted", "deckmount"],
    ["deck mount", "deckmount"],
    ["t&s", "tub shower"],
    ["rose gold", "rosegold"],
    ["stainless steel", "steel"],
  ] as const
)
  .slice()
  .sort((a, b) => b[0].length - a[0].length)
  .map(([from, to]) => [new RegExp(`(^|[^a-z0-9])${from.replace(/[.*+?^${}()|[\]\\&]/g, "\\$&")}(?=$|[^a-z0-9])`, "g"), `$1${to}`]);

/** Single words (after plurals are removed) → the word used in the product sheet. */
const WORDS: Record<string, string> = {
  commode: "toilet", wc: "toilet", closet: "toilet", toilet: "toilet", lavatory: "basin", lav: "basin",
  washbasin: "basin", vessel: "basin", tap: "faucet", mixer: "faucet", cock: "faucet", faucet: "faucet",
  hs: "handshower", handshower: "handshower", sh: "showerhead", rainhead: "showerhead", showerhead: "showerhead",
  jacuzzi: "spa", jaccuzi: "spa", whirlpool: "spa", geyser: "heatpump", geysers: "heatpump",
  "1h": "singlehandle", "2h": "twohandle", wm: "wallmount", dm: "deckmount", th: "thermostatic",
  thermostat: "thermostatic", ss: "steel", matt: "matte", chrome: "chrome", cp: "chrome",
  mirrors: "mirror", tub: "bathtub", bathtub: "bathtub", shelf: "shelf", cabinet: "vanity",
};

const DIACRITICS = /[̀-ͯ]/g;

/** One word in its plain form: "Taps" → "tap", "basins" → "basin". */
function stem(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** Text → the list of plain words both sides are compared in. */
export function normalizeWords(text: string): string[] {
  let t = ` ${text.toLowerCase().normalize("NFKD").replace(DIACRITICS, "")} `.replace(/[_/,()+]/g, " ").replace(/([a-z])-(?=[a-z])/g, "$1 ");
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  return t
    .split(/[^a-z0-9&.-]+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(Boolean)
    .map((w) => {
      const s = stem(w);
      return WORDS[w] ?? WORDS[s] ?? s;
    });
}

const hayCache = new WeakMap<Product, string>();

/** Everything searchable about a product, already normalised. */
export function productHay(p: Product): string {
  let h = hayCache.get(p);
  if (h == null) {
    const words = normalizeWords(`${p.name} ${p.brand} ${p.series ?? ""} ${p.subCategory} ${p.finish} ${p.finishFamily}`);
    h = ` ${p.code.toLowerCase()} ${words.join(" ")} `;
    hayCache.set(p, h);
  }
  return h;
}

export type PreparedQuery = {
  /** Every word must be found in the product. */
  words: string[];
  /** The query as the customer typed it, with spelling fixed, when something was fixed. */
  correctedText?: string;
  /** A product code typed exactly, if the query looks like one. */
  code?: string;
};

/** Vocabulary of the catalogue (word → how many products use it), built once per product list. */
const vocabCache = new WeakMap<readonly Product[], Map<string, number>>();
export function vocabulary(products: readonly Product[]): Map<string, number> {
  let v = vocabCache.get(products);
  if (!v) {
    v = new Map();
    for (const p of products) for (const w of new Set(productHay(p).trim().split(" "))) v.set(w, (v.get(w) ?? 0) + 1);
    vocabCache.set(products, v);
  }
  return v;
}

/** Number of single-letter edits (with swaps of neighbours) between two words, stopping early past `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      cur.push(d);
      best = Math.min(best, d);
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** The closest catalogue word to a misspelt one, or null when nothing is close enough. */
function correct(word: string, vocab: Map<string, number>): string | null {
  if (word.length < 4 || /\d/.test(word)) return null;
  const max = word.length >= 7 ? 2 : 1;
  let best: string | null = null;
  let bestD = max + 1;
  let bestN = 0;
  for (const [w, n] of vocab) {
    if (w.length < 3 || /\d/.test(w)) continue;
    const d = editDistance(word, w, max);
    if (d < bestD || (d === bestD && n > bestN)) {
      best = w;
      bestD = d;
      bestN = n;
    }
  }
  return bestD <= max ? best : null;
}

/** Turns what the customer typed into words to look for, fixing words no product contains. */
export function prepareQuery(q: string, products: readonly Product[]): PreparedQuery {
  const raw = q.trim();
  const words = normalizeWords(raw);
  if (!words.length) return { words: [] };
  const vocab = vocabulary(products);
  const known = (w: string) => vocab.has(w) || /\d/.test(w) || [...vocab.keys()].some((v) => v.startsWith(w));
  let fixed = false;
  const out = words.map((w) => {
    if (known(w)) return w;
    const c = correct(w, vocab);
    if (c) {
      fixed = true;
      return c;
    }
    return w;
  });
  // Run the fixed words through again, so "shwer head" → "shower head" → one word.
  const final = fixed ? normalizeWords(out.join(" ")) : out;
  const code = /^[a-z0-9][a-z0-9.\-/]{2,}$/i.test(raw) && /\d/.test(raw) ? raw.toLowerCase() : undefined;
  return { words: final, ...(fixed ? { correctedText: displayWords(final) } : {}), ...(code ? { code } : {}) };
}

export function matchesPrepared(p: Product, q: PreparedQuery): boolean {
  if (!q.words.length) return true;
  const hay = productHay(p);
  const code = p.code.toLowerCase();
  // Words match from their start ("show" finds "shower", but "spa" doesn't find "spacer"); codes match anywhere.
  // Short words must match whole ("spa" is not "spare").
  return q.words.every((w) => hay.includes(w.length <= 3 ? ` ${w} ` : ` ${w}`) || (/\d/.test(w) && code.includes(w)));
}

/** Higher = better match: exact code first, then words found in the product's own name. */
export function relevance(p: Product, q: PreparedQuery): number {
  let score = 0;
  const code = p.code.toLowerCase();
  if (q.code && code === q.code) score += 1000;
  else if (q.code && code.startsWith(q.code)) score += 200;
  const name = ` ${normalizeWords(p.name).join(" ")} `;
  for (const w of q.words) if (name.includes(` ${w} `)) score += 10;
  else if (name.includes(w)) score += 4;
  return score;
}

/** Joined words written back out for people, e.g. "healthfaucet" → "health faucet". */
const DISPLAY: Record<string, string> = {
  seatcover: "seat cover", handshower: "hand shower", showerhead: "shower head", showerarm: "shower arm",
  healthfaucet: "health faucet", bibtap: "bib tap", anglevalve: "angle valve", towelbar: "towel bar",
  towelring: "towel ring", soapdish: "soap dish", paperholder: "paper holder", floordrain: "floor drain",
  bottletrap: "bottle trap", bathtub: "bath tub", heatpump: "heat pump", watertank: "water tank",
  kitchensink: "kitchen sink", singlehandle: "single handle", twohandle: "two handle", wallmount: "wall mount",
  deckmount: "deck mount", rosegold: "rose gold",
};

export function displayWords(words: string[]): string {
  return words.map((w) => DISPLAY[w] ?? w).join(" ");
}
