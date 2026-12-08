"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-guard";
import { repo, ORDER_STATUSES } from "@/lib/data/exports";
import type { DiscountRule, EnquiryStatus, OrderStatus, OrderTracking } from "@/lib/types";
import { cleanRefund, cleanTracking, NOTIFY_ON, statusChange } from "@/lib/services/order-updates";
import { sendRefundEmail, sendStatusEmail } from "@/lib/adapters/email";
import { ENQUIRY_STATUSES } from "@/lib/services/enquiry";

const num = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export type OrderActionState = { ok?: string; error?: string };

/** Saves a new status (and courier details), records it in the order's history and emails the customer. */
export async function updateOrderStatus(prev: OrderActionState, form: FormData): Promise<OrderActionState> {
  await requireAdmin();
  const status = String(form.get("status")) as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) return { error: "Choose a status." };
  const order = await repo.getOrder(String(form.get("id")));
  if (!order) return { error: "Order not found." };
  let tracking: OrderTracking | undefined;
  if (form.has("courier")) {
    const t = cleanTracking({ courier: String(form.get("courier") ?? ""), number: String(form.get("trackingNumber") ?? ""), url: String(form.get("trackingUrl") ?? "") });
    if (t && "error" in t) return { error: t.error };
    tracking = t;
  }
  const change = statusChange(order, status, {
    by: "store",
    now: new Date(),
    reason: String(form.get("reason") ?? ""),
    ...(form.has("courier") ? { tracking } : {}),
  });
  if ("error" in change) return { error: change.error };
  const updated = await repo.updateOrder(order.id, change.patch);
  // The list page's quick form has no checkbox: it always emails.
  const notify = !form.has("notifyShown") || form.get("notify") === "on";
  let emailed = false;
  if (updated && change.changed && notify && NOTIFY_ON.includes(status)) {
    await sendStatusEmail(updated).catch(() => {});
    emailed = true;
  }
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath("/", "layout");
  return { ok: change.changed ? `Saved as ${status}.${emailed ? " The customer has been emailed." : ""}` : "Saved." };
}

/** Quick status change from the orders list. */
export async function setOrderStatus(form: FormData): Promise<void> {
  await updateOrderStatus({}, form);
}

/** Records a refund paid to the customer (Razorpay dashboard, UPI or bank transfer). */
export async function recordRefund(prev: OrderActionState, form: FormData): Promise<OrderActionState> {
  await requireAdmin();
  const order = await repo.getOrder(String(form.get("id")));
  if (!order) return { error: "Order not found." };
  const r = cleanRefund({ amount: String(form.get("amount") ?? ""), method: String(form.get("method") ?? ""), reference: String(form.get("reference") ?? "") }, new Date(), order.total);
  if ("error" in r) return { error: r.error };
  const updated = await repo.updateOrder(order.id, { refund: r.refund });
  if (updated && form.get("notify") === "on") await sendRefundEmail(updated).catch(() => {});
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath("/admin");
  return { ok: "Refund recorded." };
}

export async function addDiscount(form: FormData) {
  await requireAdmin();
  const scope = String(form.get("scope")) as DiscountRule["scope"];
  const kind = String(form.get("kind")) as DiscountRule["kind"];
  const target = String(form.get("target") ?? "").trim();
  const value = num(form.get("value"));
  if (!["product", "category", "brand"].includes(scope) || !["percent", "amount"].includes(kind) || !target || !value) return;
  if (kind === "percent" && value >= 100) return;
  const s = await repo.getSettings();
  s.discounts.push({ id: randomUUID(), scope, target, kind, value, active: true });
  await repo.saveSettings(s);
  revalidatePath("/", "layout");
}

export async function toggleDiscount(form: FormData) {
  await requireAdmin();
  const s = await repo.getSettings();
  const id = String(form.get("id"));
  if (form.get("delete")) s.discounts = s.discounts.filter((d) => d.id !== id);
  else s.discounts = s.discounts.map((d) => (d.id === id ? { ...d, active: !d.active } : d));
  await repo.saveSettings(s);
  revalidatePath("/", "layout");
}

export async function saveDelivery(form: FormData) {
  await requireAdmin();
  const s = await repo.getSettings();
  s.delivery.defaultFee = { local: num(form.get("defaultLocal")), courier: num(form.get("defaultCourier")) };
  s.delivery.freeAbove = num(form.get("freeAbove"));
  s.delivery.courierEnabled = form.get("courierEnabled") === "on";
  s.delivery.localPins = [...new Set(String(form.get("localPins") ?? "").match(/[1-9][0-9]{5}/g) ?? [])];
  const categoryFees: typeof s.delivery.categoryFees = {};
  for (const cat of Object.keys(s.categories)) {
    const l = form.get(`cat-local:${cat}`);
    const c = form.get(`cat-courier:${cat}`);
    if (l !== "" && l != null && c !== "" && c != null) categoryFees[cat] = { local: num(l), courier: num(c) };
  }
  s.delivery.categoryFees = categoryFees;
  await repo.saveSettings(s);
  revalidatePath("/", "layout");
}

export async function saveProductFee(form: FormData) {
  await requireAdmin();
  const s = await repo.getSettings();
  const code = String(form.get("code") ?? "").trim();
  if (!code) return;
  if (form.get("delete")) delete s.delivery.productFees[code];
  else s.delivery.productFees[code] = { local: num(form.get("local")), courier: num(form.get("courier")) };
  await repo.saveSettings(s);
  revalidatePath("/", "layout");
}

export async function saveCategories(form: FormData) {
  await requireAdmin();
  const s = await repo.getSettings();
  for (const cat of Object.keys(s.categories)) {
    const menu = String(form.get(`menu:${cat}`) ?? "").trim();
    s.categories[cat] = { menu: menu || s.categories[cat].menu, hidden: form.get(`hidden:${cat}`) === "on" };
  }
  const menus = [...new Set(Object.values(s.categories).map((c) => c.menu))];
  s.menuOrder = [...s.menuOrder.filter((m) => menus.includes(m)), ...menus.filter((m) => !s.menuOrder.includes(m))];
  await repo.saveSettings(s);
  revalidatePath("/", "layout");
}

export async function updateEnquiry(form: FormData) {
  await requireAdmin();
  const status = String(form.get("status"));
  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) return;
  await repo.updateEnquiry(String(form.get("id")), { status: status as EnquiryStatus, note: String(form.get("note") ?? "").slice(0, 1000) });
  revalidatePath("/admin/enquiries");
}

/** Approves or turns down a trade account, and sets its percent off MRP. */
export async function decideTrade(form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").toLowerCase();
  const status = String(form.get("status") ?? "");
  if (!["approved", "rejected", "pending"].includes(status)) return;
  const account = await repo.getAccount(email);
  if (!account?.trade) return;
  const discount = Math.round(Math.min(90, num(form.get("discount"))) * 10) / 10;
  account.trade = { ...account.trade, status: status as "approved" | "rejected" | "pending", discount, decidedAt: new Date().toISOString() };
  account.updatedAt = new Date().toISOString();
  await repo.saveAccount(account);
  revalidatePath("/admin/trade");
}
