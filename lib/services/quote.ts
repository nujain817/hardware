import type { CartLine, Enquiry, Product, QuoteLine, StockMap } from "../types.ts";
import { isValidPin } from "./delivery.ts";
import { validateEnquiry, type EnquiryInput } from "./enquiry.ts";

export type QuoteInput = EnquiryInput & { lines?: CartLine[]; pin?: string; contactBy?: string };

const MAX_LINES = 60;
const MAX_QTY = 999;

/**
 * Turns a bag into a quote request (a lead). Prices come from the server, never the browser.
 * Out-of-stock pieces are allowed: they can be ordered in, and the store says how long it takes.
 */
export function buildQuoteRequest(
  input: QuoteInput,
  ctx: { byCode: Map<string, Product>; visible: Set<string>; stock: StockMap; priceOf: (p: Product) => number; displayName: (n: string) => string },
): { ok: false; errors: string[] } | { ok: true; value: Omit<Enquiry, "id" | "number" | "createdAt" | "status" | "note"> } {
  const errors: string[] = [];
  const merged = new Map<string, number>();
  for (const l of (Array.isArray(input.lines) ? input.lines : []).slice(0, MAX_LINES)) {
    const qty = Math.min(MAX_QTY, Math.floor(Number(l?.qty)));
    if (typeof l?.code === "string" && qty > 0) merged.set(l.code, Math.min(MAX_QTY, (merged.get(l.code) ?? 0) + qty));
  }
  const items: QuoteLine[] = [];
  for (const [code, qty] of merged) {
    const p = ctx.byCode.get(code);
    if (!p || !ctx.visible.has(code)) continue;
    items.push({ code, name: ctx.displayName(p.name), brand: p.brand, finish: p.finish, qty, mrp: p.mrp, price: ctx.priceOf(p), inStock: (ctx.stock[code] ?? 0) >= qty });
  }
  if (!items.length) errors.push("Your bag is empty. Add the products you'd like a price for.");
  const pin = String(input.pin ?? "").trim();
  if (pin && !isValidPin(pin)) errors.push("Enter a valid 6-digit PIN code, or leave it empty.");
  const contactBy = (["call", "whatsapp", "email"] as const).find((c) => c === input.contactBy);
  const total = items.reduce((t, i) => t + i.price * i.qty, 0);
  const pieces = items.reduce((t, i) => t + i.qty, 0);
  const v = validateEnquiry({
    ...input,
    lookingFor: `Quote for ${pieces} ${pieces === 1 ? "piece" : "pieces"}: ${items.slice(0, 3).map((i) => `${i.brand} ${i.name}`).join(", ")}${items.length > 3 ? ` and ${items.length - 3} more` : ""}`,
    brand: [...new Set(items.map((i) => i.brand))].join(", "),
    quantity: String(pieces),
    source: "quote list",
  });
  if (!v.ok) errors.unshift(...v.errors);
  if (contactBy === "email" && v.ok && !v.value.email) errors.push("Enter your email, or choose call or WhatsApp.");
  if (errors.length || !v.ok) return { ok: false, errors };
  return { ok: true, value: { ...v.value, kind: "quote", items, pin: pin || undefined, estimate: total, ...(contactBy ? { contactBy } : {}) } };
}
