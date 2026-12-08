"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/exports";
import { ACCOUNTS_MISSING } from "@/lib/data/repo";
import { blankAccount, currentAccount } from "@/lib/accounts";
import { saveProfile } from "@/lib/auth";
import { enquiryNumber, validateEnquiry } from "@/lib/services/enquiry";
import { sendEnquiryEmail } from "@/lib/adapters/email";
import { sendLeadWhatsApp } from "@/lib/adapters/whatsapp";
import { tooMany } from "@/lib/rate-limit";
import type { Enquiry } from "@/lib/types";
import { PROFESSIONS } from "@/lib/trade";

export type TradeState = { ok?: boolean; errors?: string[]; values?: Record<string, string> };

const FIELDS = ["company", "profession", "name", "phone", "city", "gstin", "website"] as const;
const clip = (v: string, n: number) => v.replace(/\s+/g, " ").trim().slice(0, n);

/** A signed-in customer applies for trade prices. The owner approves it in Admin → Trade accounts. */
export async function applyTrade(prev: TradeState, form: FormData): Promise<TradeState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  if (String(form.get("website2") ?? "")) return { ok: true }; // bot trap
  const { user, account } = await currentAccount();
  if (!user) return { errors: ["Please sign in first."], values };
  if (await tooMany("trade", 3, 60 * 60 * 1000)) return { errors: ["Please wait a little before trying again."], values };
  const company = clip(values.company, 100);
  const profession = PROFESSIONS.find((p) => p === values.profession) ?? "";
  const gstin = clip(values.gstin, 15).toUpperCase();
  const website = clip(values.website, 200);
  const errors: string[] = [];
  if (company.length < 2) errors.push("Enter your firm or company name.");
  if (!profession) errors.push("Choose what you do.");
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gstin)) errors.push("Check your GSTIN (15 characters), or leave it empty.");
  const v = validateEnquiry({ name: values.name, phone: values.phone, email: user.email, city: values.city, lookingFor: `Trade account: ${company} (${profession || "?"})`, source: "trade application" });
  if (!v.ok) errors.push(...v.errors);
  if (clip(values.city, 80).length < 2) errors.push("Enter your city.");
  if (errors.length || !v.ok) return { errors: [...new Set(errors)], values };

  const acc = account ?? blankAccount(user);
  if (acc.trade?.status === "approved") return { ok: true };
  const now = new Date();
  acc.name = v.value.name;
  acc.phone = v.value.phone;
  acc.trade = { status: "pending", company, profession, city: v.value.city, gstin, website, appliedAt: now.toISOString(), discount: acc.trade?.discount ?? 0 };
  acc.updatedAt = now.toISOString();
  try {
    await repo.saveAccount(acc);
  } catch (err) {
    console.error("Trade application:", err);
    return { errors: [err instanceof Error && err.message === ACCOUNTS_MISSING ? "Trade accounts aren't switched on yet. Please call or WhatsApp us." : "We couldn't save that just now. Please try again."], values };
  }
  // Also a lead, so the owner is alerted on WhatsApp and email like any other request.
  const id = randomUUID();
  const lead: Enquiry = {
    id, number: enquiryNumber(now, id).replace(/^EQ/, "TR"), createdAt: now.toISOString(), status: "new", note: "", kind: "trade", account: user.email,
    ...v.value, details: [gstin && `GSTIN: ${gstin}`, website && `Website: ${website}`].filter(Boolean).join("\n"),
  };
  await Promise.all([
    repo.createEnquiry(lead).catch((e) => console.error("Trade lead:", e)),
    sendEnquiryEmail(lead).catch(() => {}),
    sendLeadWhatsApp(lead),
    saveProfile(user, { name: acc.name, phone: acc.phone }),
  ]);
  revalidatePath("/trade");
  return { ok: true };
}
