"use server";

import { randomUUID } from "node:crypto";
import { repo } from "@/lib/data/exports";
import { enquiryNumber } from "@/lib/services/enquiry";
import { buildQuoteRequest } from "@/lib/services/quote";
import { displayName } from "@/lib/services/catalog";
import { loadShop } from "@/lib/shop";
import { tooMany } from "@/lib/rate-limit";
import { sendQuoteEmails } from "@/lib/adapters/email";
import { sendLeadWhatsApp } from "@/lib/adapters/whatsapp";
import { getUser, saveProfile } from "@/lib/auth";
import { leadWhatsAppText } from "@/lib/services/lead-message";
import type { CartLine } from "@/lib/types";

export type QuoteState = { ok?: string; whatsapp?: string; errors?: string[]; values?: Record<string, string> };

const FIELDS = ["name", "phone", "city", "pin", "details", "contactBy"] as const;

/**
 * A signed-in customer sends their quote list. Saved as a lead in the admin, and the owner is
 * alerted on WhatsApp (and email, when set up). The customer also gets a ready-to-send WhatsApp message.
 */
export async function requestQuote(prev: QuoteState, form: FormData): Promise<QuoteState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  const user = await getUser();
  if (!user) return { errors: ["Please sign in to send your request. Your list is kept."], values };
  values.email = user.email;
  // Hidden field real people never fill in: quietly drop bot submissions.
  if (String(form.get("website") ?? "")) return { ok: "received" };
  if (await tooMany("quote", 6)) return { errors: ["You've sent several requests in a short time. Please wait a few minutes, or call or WhatsApp us."], values };
  let lines: CartLine[] = [];
  try {
    lines = JSON.parse(String(form.get("lines") ?? "[]"));
  } catch {
    // An empty bag is reported below.
  }
  const shop = await loadShop();
  const r = buildQuoteRequest({ ...values, lines }, {
    byCode: shop.byCode,
    visible: new Set(shop.products.map((p) => p.code)),
    stock: shop.stock,
    priceOf: shop.priceOf,
    displayName,
  });
  if (!r.ok) return { errors: r.errors, values };
  const id = randomUUID();
  const now = new Date();
  const lead = { id, number: enquiryNumber(now, id).replace(/^EQ/, "QT"), createdAt: now.toISOString(), status: "new" as const, note: "", account: user.email, ...r.value };
  try {
    await repo.createEnquiry(lead);
  } catch {
    return { errors: ["We couldn't send your request just now. Please try again, or call or WhatsApp us."], values };
  }
  await Promise.all([sendQuoteEmails(lead).catch(() => {}), sendLeadWhatsApp(lead), saveProfile(user, { name: lead.name, phone: lead.phone })]);
  return { ok: lead.number, whatsapp: leadWhatsAppText(lead) };
}
