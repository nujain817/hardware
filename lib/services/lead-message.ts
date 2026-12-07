import type { Enquiry } from "../types.ts";

/** "Kohler Vive basin", not "Kohler Kohler Vive basin". */
const withBrand = (brand: string, name: string) => (name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`);
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/**
 * The WhatsApp message a customer sends us after a request, typed in for them.
 * Free click-to-chat: no WhatsApp API needed, so it works from day one.
 */
export function leadWhatsAppText(e: Enquiry): string {
  const who = [`Name: ${e.name}`, `Mobile: ${e.phone}`, e.city && `City: ${e.city}`, e.pin && `PIN: ${e.pin}`].filter(Boolean);
  if (e.kind === "quote" && e.items?.length) {
    const lines = e.items.slice(0, 25).map((i, n) => `${n + 1}. ${withBrand(i.brand, i.name)} (${i.finish}, ${i.code}) x ${i.qty}`);
    if (e.items.length > 25) lines.push(`and ${e.items.length - 25} more`);
    return [
      `Hello, I've sent quote request ${e.number} on your website.`,
      "",
      ...lines,
      `Total at website prices: ${inr(e.estimate ?? 0)}`,
      "",
      ...who,
      ...(e.details ? [`Note: ${e.details}`] : []),
    ].join("\n");
  }
  return [
    `Hello, I'm looking for a product that isn't on your website (ref ${e.number}).`,
    "",
    `Looking for: ${e.lookingFor}`,
    ...(e.details ? [`Details: ${e.details}`] : []),
    ...(e.photo ? ["(I've attached a photo on the website form.)"] : []),
    "",
    ...who,
  ].join("\n");
}
