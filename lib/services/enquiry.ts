import type { Enquiry } from "../types.ts";

export const ENQUIRY_STATUSES = ["new", "contacted", "closed"] as const;

export type EnquiryInput = Partial<Record<"name" | "phone" | "email" | "city" | "lookingFor" | "brand" | "quantity" | "details" | "source", string>>;

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

/** Checks a customer enquiry and returns either errors or the cleaned fields. */
export function validateEnquiry(input: EnquiryInput):
  | { ok: false; errors: string[] }
  | { ok: true; value: Omit<Enquiry, "id" | "number" | "createdAt" | "status" | "note"> } {
  const v = {
    name: clip(input.name, 80),
    phone: clip(input.phone, 20).replace(/[\s-]/g, ""),
    email: clip(input.email, 120),
    city: clip(input.city, 80),
    lookingFor: clip(input.lookingFor, 200),
    brand: clip(input.brand, 80),
    quantity: clip(input.quantity, 40),
    details: clip(input.details, 2000),
    source: clip(input.source, 200),
  };
  const errors: string[] = [];
  if (v.name.length < 2) errors.push("Please enter your name.");
  if (!/^(\+?91)?[6-9]\d{9}$/.test(v.phone)) errors.push("Please enter a 10-digit mobile number.");
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.push("Please check your email address.");
  if (v.lookingFor.length < 3) errors.push("Tell us what you're looking for.");
  return errors.length ? { ok: false, errors } : { ok: true, value: v };
}

/** Short reference like EQ261204-7F3A. */
export function enquiryNumber(now: Date, id: string): string {
  const d = now.toISOString().slice(2, 10).replace(/-/g, "");
  return `EQ${d}-${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
}
