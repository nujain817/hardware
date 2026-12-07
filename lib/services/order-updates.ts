import type { Order, OrderStatus, OrderTracking } from "../types.ts";
import type { OrderPatch } from "../data/repo.ts";

/** Statuses where the goods haven't left the store yet, so the customer may still cancel. */
export const CANCELLABLE: OrderStatus[] = ["pending_payment", "placed", "packed"];

/** Status changes the customer hears about by email. */
export const NOTIFY_ON: OrderStatus[] = ["packed", "dispatched", "delivered", "cancelled"];

export function canCustomerCancel(o: Order): boolean {
  return CANCELLABLE.includes(o.status);
}

/** Money to give back: an online payment that was taken, on an order that was then cancelled. */
export function refundDue(o: Order): number {
  if (o.status !== "cancelled" || o.payment !== "online" || !o.paid || o.refund) return 0;
  return o.total;
}

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

/** Cleans what the store typed for the courier. Empty courier and number = no tracking. */
export function cleanTracking(input: { courier?: string; number?: string; url?: string }): OrderTracking | undefined | { error: string } {
  const courier = clip(input.courier, 60);
  const number = clip(input.number, 60);
  const url = clip(input.url, 300);
  if (!courier && !number && !url) return undefined;
  if (!courier || !number) return { error: "Enter both the courier name and the tracking number." };
  if (url && !/^https:\/\/[^\s]+$/i.test(url)) return { error: "The tracking link must start with https://" };
  return { courier, number, ...(url ? { url } : {}) };
}

/**
 * The change to save when an order moves to a new status. Records it in the order's history,
 * marks cash on delivery as paid once delivered, and notes who cancelled and why.
 */
export function statusChange(
  o: Order,
  next: OrderStatus,
  ctx: { by: "customer" | "store"; now: Date; reason?: string; tracking?: OrderTracking },
): { patch: OrderPatch; changed: boolean } | { error: string } {
  const at = ctx.now.toISOString();
  if (ctx.by === "customer") {
    if (next !== "cancelled") return { error: "You can only cancel an order." };
    if (!canCustomerCancel(o)) return { error: "This order has already left our store, so it can't be cancelled here. Please call or WhatsApp us." };
  }
  const patch: OrderPatch = {};
  if (ctx.tracking !== undefined) patch.tracking = ctx.tracking;
  const changed = next !== o.status;
  if (changed) {
    patch.status = next;
    patch.history = [...(o.history ?? [{ status: o.status, at: o.createdAt, by: "system" as const }]), { status: next, at, by: ctx.by }];
    // Cash on delivery is collected on delivery.
    if (next === "delivered" && o.payment === "cod") patch.paid = true;
    if (next === "cancelled") patch.cancellation = { by: ctx.by, reason: clip(ctx.reason, 300), at };
  }
  return { patch, changed };
}

export function cleanRefund(input: { amount?: string; method?: string; reference?: string }, now: Date, max: number) {
  const amount = Math.round(Number(input.amount) * 100) / 100;
  const method = clip(input.method, 40);
  const reference = clip(input.reference, 80);
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter the amount refunded." };
  if (amount > max) return { error: "The refund can't be more than the order total." };
  if (!method) return { error: "Say how the refund was paid (for example UPI or Razorpay)." };
  return { refund: { amount, method, reference, at: now.toISOString() } };
}
