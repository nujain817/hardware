"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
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
