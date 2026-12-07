/** Store identity. Placeholders until the owner sends the real details. */
export const STORE = {
  name: "Sovelle",
  tagline: "The World of Fine Living",
  /** One-line brand description, used on the home page, About page and in search results. */
  description: "A premium destination for everything that makes a house feel exceptional.",
  /** What the store covers, as shown to customers. */
  categories: ["Bath", "Kitchen", "Tiles", "Surfaces", "Lighting", "Furniture", "Home Essentials"],
  address: "[Showroom address]",
  phone: "[Phone]",
  /** WhatsApp business number, digits with country code (e.g. 919800000000). NEXT_PUBLIC_WHATSAPP_NUMBER overrides it. */
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919818352027").replace(/\D/g, ""),
  email: "[Email]",
  gstin: "[GSTIN]",
  /**
   * Showroom details for Google (search results, Maps). Anything left in [square brackets]
   * is treated as "not filled in yet" and left out of the data Google reads.
   */
  showroom: {
    street: "[Street address]",
    city: "[City]",
    state: "[State]",
    pin: "[PIN code]",
    /** Map pin, from Google Maps (right-click the showroom, copy the two numbers). */
    lat: null as number | null,
    lng: null as number | null,
    /** Opening hours, e.g. ["Mo-Sa 10:30-19:30"]. */
    hours: [] as string[],
  },
  /** Instagram, Facebook, YouTube page links, once they exist. */
  socialLinks: [] as string[],
  /** The code Google Search Console gives for the "HTML tag" check. NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION overrides it. */
  googleSiteVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
};

/**
 * How customers buy. "quote" (default): the bag becomes a quote request that arrives as a lead,
 * with no online payment or checkout. "cod": the bag goes to checkout with cash on delivery.
 * Set NEXT_PUBLIC_ORDERING=cod in Netlify to switch online orders back on.
 */
export const ORDERING: "quote" | "cod" = process.env.NEXT_PUBLIC_ORDERING === "cod" ? "cod" : "quote";
export const QUOTE_MODE = ORDERING === "quote";

/** The short promise used in page descriptions for Google. */
export const BUY_NOTE = QUOTE_MODE ? "free quote including delivery" : "cash on delivery";

/** True for a value still waiting for the owner, like "[City]". */
export function isPlaceholder(v: string | null | undefined): boolean {
  return !v || /^\[.*\]$/.test(v.trim());
}

/** Click-to-chat link that opens WhatsApp with the message typed in, ready to send. Free; no API needed. */
export function whatsappLink(text: string, number = STORE.whatsapp): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** The WhatsApp number written for people, e.g. +91 98183 52027. */
export function whatsappDisplay(number = STORE.whatsapp): string {
  return `+${number.replace(/^91(\d{5})(\d{5})$/, "91 $1 $2")}`;
}
