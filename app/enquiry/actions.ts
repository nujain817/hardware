"use server";

import { randomUUID } from "node:crypto";
import { repo } from "@/lib/data/exports";
import { enquiryNumber, validateEnquiry } from "@/lib/services/enquiry";
import { sendEnquiryEmail } from "@/lib/adapters/email";
import { sendLeadWhatsApp } from "@/lib/adapters/whatsapp";
import { tooMany } from "@/lib/rate-limit";
import { loadShop } from "@/lib/shop";
import { displayName } from "@/lib/services/catalog";
import { getUser } from "@/lib/auth";
import { photoProblem, saveLeadPhoto } from "@/lib/adapters/lead-photos";
import { leadWhatsAppText } from "@/lib/services/lead-message";
import type { Enquiry } from "@/lib/types";

export type EnquiryState = { ok?: string; whatsapp?: string; errors?: string[]; values?: Record<string, string>; tries?: number };

const FIELDS = ["name", "phone", "email", "city", "lookingFor", "brand", "quantity", "details", "link", "source"] as const;

/** Contact us: a product that isn't on the site. Saved as a lead; the owner is alerted on WhatsApp and email. */
export async function submitEnquiry(prev: EnquiryState, form: FormData): Promise<EnquiryState> {
  // Hidden field real people never fill in: quietly drop bot submissions.
  if (String(form.get("website") ?? "")) return { ok: "received" };
  const input = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  const again = { values: input, tries: (prev.tries ?? 0) + 1 };
  if (await tooMany("enquiry")) return { errors: ["You've sent several enquiries in a short time. Please wait a few minutes, or call or WhatsApp us."], ...again };
  const link = input.link.trim().slice(0, 500);
  const v = validateEnquiry({ ...input, details: [link && `Link: ${link}`, input.details.trim()].filter(Boolean).join("\n") });
  const photo = form.get("photo");
  const file = photo instanceof File && photo.size > 0 ? photo : null;
  const problem = photoProblem(file);
  // Send the typed values back so the form keeps them after an error (the photo has to be chosen again).
  if (!v.ok || problem) return { errors: [...(v.ok ? [] : v.errors), ...(problem ? [problem] : [])], ...again };
  const user = await getUser();
  const id = randomUUID();
  const now = new Date();
  const enquiry: Enquiry = { id, number: enquiryNumber(now, id), createdAt: now.toISOString(), status: "new", note: "", kind: "enquiry", ...v.value, ...(user ? { account: user.email } : {}) };
  enquiry.photo = await saveLeadPhoto(id, file);
  try {
    await repo.createEnquiry(enquiry);
  } catch {
    return { errors: ["We couldn't send your enquiry just now. Please try again, or WhatsApp us."], ...again };
  }
  await Promise.all([sendEnquiryEmail(enquiry).catch(() => {}), sendLeadWhatsApp(enquiry)]);
  return { ok: enquiry.number, whatsapp: leadWhatsAppText(enquiry) };
}

export type NotifyState = { ok?: boolean; errors?: string[]; values?: Record<string, string> };

/** "Notify me when it's back": saved with the enquiries, emailed automatically after a stock upload. */
export async function requestStockAlert(prev: NotifyState, form: FormData): Promise<NotifyState> {
  if (String(form.get("website") ?? "")) return { ok: true };
  const code = String(form.get("code") ?? "").slice(0, 60);
  const values = { name: String(form.get("name") ?? ""), phone: String(form.get("phone") ?? ""), email: String(form.get("email") ?? "") };
  if (await tooMany("notify")) return { errors: ["You've sent several requests in a short time. Please wait a few minutes."], values };
  const shop = await loadShop();
  const product = shop.byCode.get(code);
  if (!product) return { errors: ["That product is no longer listed."], values };
  if (!values.email.trim()) return { errors: ["Enter your email so we can tell you when it's back."], values };
  const v = validateEnquiry({ ...values, lookingFor: `Back in stock: ${displayName(product.name)} (${product.finish})`, brand: product.brand, quantity: String(form.get("quantity") ?? ""), source: code });
  if (!v.ok) return { errors: v.errors, values };
  const id = randomUUID();
  const now = new Date();
  const enquiry = { id, number: enquiryNumber(now, id), createdAt: now.toISOString(), status: "new" as const, note: "", kind: "notify" as const, code, ...v.value };
  try {
    await repo.createEnquiry(enquiry);
  } catch {
    return { errors: ["We couldn't save that just now. Please try again."], values };
  }
  await Promise.all([sendEnquiryEmail(enquiry).catch(() => {}), sendLeadWhatsApp(enquiry)]);
  return { ok: true };
}
