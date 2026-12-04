import type { CartLine, DeliveryMethod, Order, OrderLine, Product, Settings, StockMap } from "../types.ts";
import { deliveryOptions, isValidPin, unitFee } from "./delivery.ts";
import { priceFor } from "./pricing.ts";

export type CheckoutInput = {
  lines: CartLine[];
  customer: { name: string; phone: string };
  address: { line1: string; line2?: string; city: string; state: string; pin: string };
  gstin?: string;
  delivery: DeliveryMethod;
  payment: "online" | "cod";
};

const PHONE = /^(\+91)?[6-9][0-9]{9}$/;
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/**
 * Builds an order from a cart on the server. Prices, discounts, stock and delivery
 * fees are all recalculated here; nothing the browser sends about money is trusted.
 */
export function buildOrder(
  input: CheckoutInput,
  ctx: { email: string; byCode: Map<string, Product>; visible: Set<string>; stock: StockMap; settings: Settings; now: Date; id: string },
): { order: Order } | { errors: string[] } {
  const errors: string[] = [];
  const name = input.customer?.name?.trim() ?? "";
  const phone = (input.customer?.phone ?? "").replace(/[\s-]/g, "");
  const a = input.address ?? ({} as CheckoutInput["address"]);
  if (!name) errors.push("Enter your name.");
  if (!PHONE.test(phone)) errors.push("Enter a valid 10-digit mobile number.");
  if (!a.line1?.trim() || !a.city?.trim() || !a.state?.trim()) errors.push("Enter your full address.");
  if (!isValidPin(a.pin ?? "")) errors.push("Enter a valid 6-digit PIN code.");
  const gstin = input.gstin?.trim().toUpperCase() || undefined;
  if (gstin && !GSTIN.test(gstin)) errors.push("The GSTIN doesn't look right.");
  if (input.payment !== "online" && input.payment !== "cod") errors.push("Choose a payment method.");

  const merged = new Map<string, number>();
  for (const l of input.lines ?? []) {
    const qty = Math.floor(Number(l.qty));
    if (qty > 0) merged.set(l.code, (merged.get(l.code) ?? 0) + qty);
  }
  if (!merged.size) errors.push("Your cart is empty.");

  const items: { product: Product; qty: number }[] = [];
  for (const [code, qty] of merged) {
    const p = ctx.byCode.get(code);
    if (!p || !ctx.visible.has(code)) {
      errors.push(`An item in your cart (${code}) is no longer available.`);
      continue;
    }
    const left = ctx.stock[code] ?? 0;
    if (qty > left) errors.push(left ? `Only ${left} left of ${p.name}.` : `${p.name} is out of stock.`);
    items.push({ product: p, qty });
  }
  if (errors.length) return { errors };

  const priced = items.map(({ product, qty }) => ({ product, qty, unit: priceFor(product, ctx.settings.discounts).price }));
  const subtotal = priced.reduce((t, i) => t + i.unit * i.qty, 0);
  const option = deliveryOptions(items, a.pin, subtotal, ctx.settings.delivery).find((o) => o.method === input.delivery);
  if (!option?.available) return { errors: ["That delivery option isn't available for your PIN code."] };
  const free = option.fee === 0;

  const lines: OrderLine[] = priced.map(({ product, qty, unit }) => ({
    code: product.code,
    name: product.name,
    finish: product.finish,
    qty,
    mrp: product.mrp,
    unitPrice: unit,
    deliveryFee: free ? 0 : unitFee(product, input.delivery, ctx.settings.delivery) * qty,
  }));
  const d = ctx.now;
  const number = `FF${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${ctx.id.slice(0, 4).toUpperCase()}`;
  return {
    order: {
      id: ctx.id,
      number,
      createdAt: d.toISOString(),
      status: input.payment === "cod" ? "placed" : "pending_payment",
      payment: input.payment,
      paid: false,
      customer: { email: ctx.email, name, phone },
      address: { line1: a.line1.trim(), line2: a.line2?.trim() || undefined, city: a.city.trim(), state: a.state.trim(), pin: a.pin },
      gstin,
      delivery: input.delivery,
      lines,
      subtotal,
      deliveryTotal: option.fee,
      total: subtotal + option.fee,
    },
  };
}
