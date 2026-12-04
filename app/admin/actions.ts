"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-guard";
import { repo, ORDER_STATUSES } from "@/lib/data/exports";
import type { DiscountRule, EnquiryStatus, OrderStatus } from "@/lib/types";
import { ENQUIRY_STATUSES } from "@/lib/services/enquiry";

const num = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export async function setOrderStatus(form: FormData) {
  await requireAdmin();
  const status = String(form.get("status")) as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) return;
  const patch: { status: OrderStatus; paid?: boolean } = { status };
  // Cash on delivery is collected on delivery.
  const order = await repo.getOrder(String(form.get("id")));
  if (!order) return;
  if (status === "delivered" && order.payment === "cod") patch.paid = true;
  await repo.updateOrder(order.id, patch);
  revalidatePath("/admin");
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
