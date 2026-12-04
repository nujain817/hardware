"use server";

import { randomUUID } from "node:crypto";
import { repo } from "@/lib/data/exports";
import { enquiryNumber, validateEnquiry } from "@/lib/services/enquiry";
import { sendEnquiryEmail } from "@/lib/adapters/email";

export type EnquiryState = { ok?: string; errors?: string[]; values?: Record<string, string>; tries?: number };

const FIELDS = ["name", "phone", "email", "city", "lookingFor", "brand", "quantity", "details", "source"] as const;

export async function submitEnquiry(prev: EnquiryState, form: FormData): Promise<EnquiryState> {
  // Hidden field real people never fill in: quietly drop bot submissions.
  if (String(form.get("website") ?? "")) return { ok: "received" };
  const input = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  const v = validateEnquiry(input);
  // Send the typed values back so the form keeps them after an error.
  const again = { values: input, tries: (prev.tries ?? 0) + 1 };
  if (!v.ok) return { errors: v.errors, ...again };
  const id = randomUUID();
  const now = new Date();
  const enquiry = { id, number: enquiryNumber(now, id), createdAt: now.toISOString(), status: "new" as const, note: "", ...v.value };
  try {
    await repo.createEnquiry(enquiry);
  } catch {
    return { errors: ["We couldn't send your enquiry just now. Please try again, or call us."], ...again };
  }
  await sendEnquiryEmail(enquiry).catch(() => {});
  return { ok: enquiry.number };
}
