import type { DiscountRule, Product } from "../types.ts";

export type Price = {
  mrp: number;
  price: number;
  /** Whole-number percent off MRP, for the badge. 0 when not discounted. */
  percentOff: number;
};

function apply(rule: DiscountRule, mrp: number): number {
  const off = rule.kind === "percent" ? (mrp * rule.value) / 100 : rule.value;
  return Math.max(0, Math.round(mrp - off));
}

/**
 * Price after the best active discount. A product rule beats category and brand
 * rules; otherwise the lowest price wins. MRP already includes GST.
 */
export function priceFor(product: Product, rules: DiscountRule[]): Price {
  const mrp = product.mrp;
  const active = rules.filter((r) => r.active && r.value > 0);
  const own = active.filter((r) => r.scope === "product" && r.target === product.code);
  const pool = own.length
    ? own
    : active.filter(
        (r) =>
          (r.scope === "category" && r.target === product.category) ||
          (r.scope === "brand" && r.target === product.brand),
      );
  let price = mrp;
  for (const r of pool) price = Math.min(price, apply(r, mrp));
  // A trade account's discount on everything: used when it beats the shop's own offer.
  for (const r of active) if (r.scope === "all") price = Math.min(price, apply(r, mrp));
  const percentOff = price < mrp ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return { mrp, price, percentOff };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function formatINR(amount: number): string {
  return inr.format(amount);
}
