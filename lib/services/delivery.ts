import type { DeliveryMethod, DeliverySettings, Product } from "../types.ts";

export type DeliveryOption = { method: DeliveryMethod; label: string; fee: number; available: boolean; note?: string };

export function isValidPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin);
}

/** Fee for one unit of a product: product override, then category default, then store default. */
export function unitFee(product: Product, method: DeliveryMethod, s: DeliverySettings): number {
  if (method === "pickup") return 0;
  const f = s.productFees[product.code] ?? s.categoryFees[product.category] ?? s.defaultFee;
  return f[method];
}

/**
 * Delivery choices for a basket going to a PIN code. Fees add up per unit;
 * delivery is free when the goods total reaches the free-delivery threshold.
 */
export function deliveryOptions(
  items: { product: Product; qty: number }[],
  pin: string,
  goodsTotal: number,
  s: DeliverySettings,
): DeliveryOption[] {
  const sum = (m: DeliveryMethod) => items.reduce((t, i) => t + unitFee(i.product, m, s) * i.qty, 0);
  const free = s.freeAbove > 0 && goodsTotal >= s.freeAbove;
  const local = isValidPin(pin) && s.localPins.includes(pin);
  return [
    { method: "pickup", label: "Pick up from our showroom", fee: 0, available: true },
    {
      method: "local",
      label: "Local delivery",
      fee: free ? 0 : sum("local"),
      available: local,
      note: local ? undefined : "Not available for this PIN code",
    },
    {
      method: "courier",
      label: "Courier anywhere in India",
      fee: free ? 0 : sum("courier"),
      available: s.courierEnabled && isValidPin(pin),
      note: !s.courierEnabled ? "Not offered right now" : isValidPin(pin) ? undefined : "Enter a valid PIN code",
    },
  ];
}
