"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser, saveProfile } from "@/lib/auth";
import { repo } from "@/lib/data/exports";
import { statusChange } from "@/lib/services/order-updates";
import { sendStatusEmail } from "@/lib/adapters/email";

/** The customer cancels their own order before it leaves the store. */
export async function cancelOrder(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const user = await getUser();
  if (!user) redirect(`/login?next=/account/orders/${id}`);
  const order = await repo.getOrder(id);
  // Only the person who placed it.
  if (!order || order.customer.email !== user.email) redirect("/account");
  const change = statusChange(order, "cancelled", { by: "customer", now: new Date(), reason: String(form.get("reason") ?? "") });
  if ("error" in change) redirect(`/account/orders/${id}?cancel=late`);
  const updated = await repo.updateOrder(id, change.patch);
  if (updated && change.changed) await sendStatusEmail(updated).catch(() => {});
  revalidatePath("/", "layout");
  redirect(`/account/orders/${id}?cancel=done`);
}

/** The customer updates the name and mobile that fill in their requests. */
export async function updateProfile(form: FormData): Promise<void> {
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = String(form.get("phone") ?? "").replace(/[\s-]/g, "").replace(/^(\+?91)(?=[6-9]\d{9}$)/, "");
  if (name.length < 2) redirect("/account?profile=name");
  if (!/^[6-9]\d{9}$/.test(phone)) redirect("/account?profile=phone");
  await saveProfile(user, { name, phone });
  revalidatePath("/", "layout");
  redirect("/account?profile=saved");
}
