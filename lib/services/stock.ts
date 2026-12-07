import type { Order, StockMap } from "../types.ts";

/** An unpaid online order holds its stock for this long, then lets it go. */
export const PAYMENT_HOLD_MS = 30 * 60 * 1000;

/** Orders that still hold physical stock: placed (or awaiting payment) but not yet dispatched. */
export function isOpen(order: Order, now = Date.now()): boolean {
  if (order.status === "pending_payment") return now - Date.parse(order.createdAt) < PAYMENT_HOLD_MS;
  return order.status === "placed" || order.status === "packed";
}

/**
 * Stock the website can sell = morning Excel stock minus units in orders not yet dispatched.
 * Once an order is dispatched it has left the shelf, so the next Excel already excludes it.
 */
export function availableStock(excel: StockMap, orders: Order[], now = Date.now()): StockMap {
  const held: Record<string, number> = {};
  for (const o of orders) {
    if (!isOpen(o, now)) continue;
    for (const l of o.lines) held[l.code] = (held[l.code] ?? 0) + l.qty;
  }
  const out: StockMap = {};
  for (const [code, qty] of Object.entries(excel)) out[code] = Math.max(0, qty - (held[code] ?? 0));
  return out;
}

/** In quote mode an empty shelf isn't a dead end: the store orders it in. */
export function stockLabel(n: number, quote = false): { text: string; tone: "ok" | "low" | "out" } {
  if (n <= 0) return quote ? { text: "Available to order", tone: "low" } : { text: "Out of stock", tone: "out" };
  if (n <= 3) return { text: `Only ${n} left`, tone: "low" };
  return { text: "In stock", tone: "ok" };
}
