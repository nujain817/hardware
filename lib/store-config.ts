/** Store identity. Placeholders until the owner sends the real details. */
export const STORE = {
  name: "Finish & Flow",
  tagline: "Premium bath and kitchen fittings",
  address: "[Showroom address]",
  phone: "[Phone]",
  /** WhatsApp business number, digits with country code (e.g. 919800000000). NEXT_PUBLIC_WHATSAPP_NUMBER overrides it. */
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919818352027").replace(/\D/g, ""),
  email: "[Email]",
  gstin: "[GSTIN]",
};

/** Click-to-chat link that opens WhatsApp with the message typed in, ready to send. Free; no API needed. */
export function whatsappLink(text: string, number = STORE.whatsapp): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
