import type { Metadata } from "next";
import { QUOTE_MODE } from "@/lib/store-config";
import type { Product } from "./types.ts";
import { photoUrl } from "./photos.ts";
import { STORE, isPlaceholder } from "./store-config.ts";
import { displayName, isRealBrand } from "./services/catalog.ts";

/**
 * The site's public address. Set NEXT_PUBLIC_SITE_URL in Netlify when the real domain
 * arrives (e.g. https://www.finishandflow.in) and every canonical link, sitemap entry
 * and sharing preview switches over.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://finish-and-flow.netlify.app").replace(/\/$/, "");

export function absolute(path: string): string {
  return path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Cuts text to a search-friendly length at a word boundary. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).replace(/[\s,;:.-]+\S*$/, "")}…`;
}

/** "Kohler Anthem Thermostatic Valve" without repeating the brand when the name already has it. */
export function productTitle(p: Pick<Product, "brand" | "name">): string {
  const name = displayName(p.name);
  if (!isRealBrand(p.brand) || name.toLowerCase().startsWith(p.brand.toLowerCase())) return name;
  return `${p.brand} ${name}`;
}

/** Words people search with: the finish, unless the product has none. */
export function finishWords(p: Pick<Product, "finish" | "finishFamily">): string {
  return p.finishFamily === "Not applicable" || !p.finish ? "" : p.finish;
}

/** "Brizo Invari Tub Filler in Polished Gold", without repeating a finish the name already has. */
export function productTitleWithFinish(p: Pick<Product, "brand" | "name" | "finish" | "finishFamily">): string {
  const name = productTitle(p);
  const finish = finishWords(p);
  return finish && !name.toLowerCase().includes(finish.toLowerCase()) ? `${name} in ${finish}` : name;
}

/** Picture for search results and sharing: the real photo once it exists, otherwise the generated card. */
export function productImageUrl(p: Pick<Product, "code" | "slug">): string {
  const photo = photoUrl(p.code);
  return photo ? absolute(photo) : absolute(`/og/p/${p.slug}`);
}

const filled = (v: string | null | undefined) => (isPlaceholder(v) ? undefined : v!);

/** The shop as a business, for Google (Search and Maps). Placeholder fields are left out until filled in. */
export function storeJsonLd() {
  const s = STORE.showroom;
  const hasAddress = !isPlaceholder(s.street) && !isPlaceholder(s.city);
  return {
    "@context": "https://schema.org",
    "@type": "HomeGoodsStore",
    "@id": `${SITE_URL}/#store`,
    name: STORE.name,
    description: `${STORE.tagline}: showers, basin mixers, sanitaryware and kitchen fittings from Kohler, Brizo, Delta, Duravit and more.`,
    url: SITE_URL,
    logo: absolute("/icon.svg"),
    image: absolute("/og/store"),
    telephone: filled(STORE.phone),
    email: filled(STORE.email),
    priceRange: "₹₹₹",
    currenciesAccepted: "INR",
    paymentAccepted: QUOTE_MODE ? undefined : "Cash",
    address: hasAddress
      ? {
          "@type": "PostalAddress",
          streetAddress: s.street,
          addressLocality: s.city,
          addressRegion: filled(s.state),
          postalCode: filled(s.pin),
          addressCountry: "IN",
        }
      : { "@type": "PostalAddress", addressCountry: "IN" },
    geo: s.lat != null && s.lng != null ? { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng } : undefined,
    openingHours: s.hours.length ? s.hours : undefined,
    sameAs: STORE.socialLinks.length ? STORE.socialLinks : undefined,
    taxID: filled(STORE.gstin),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: STORE.name,
    url: SITE_URL,
    inLanguage: "en-IN",
    publisher: { "@id": `${SITE_URL}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
  };
}

/**
 * Title, description, canonical link and sharing preview for one page.
 * `path` is the page's one true address (no filters or tracking codes).
 */
export function pageMeta(o: { title: string; description: string; path: string; image?: string; imageAlt?: string; absoluteTitle?: boolean; type?: "website" | "article" }): Metadata {
  const description = clip(o.description);
  const image = o.image ?? absolute("/og/store");
  const fullTitle = o.absoluteTitle ? o.title : `${o.title} | ${STORE.name}`;
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description,
    alternates: { canonical: absolute(o.path) },
    openGraph: {
      type: o.type ?? "website",
      siteName: STORE.name,
      locale: "en_IN",
      url: absolute(o.path),
      title: fullTitle,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: o.imageAlt ?? fullTitle }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
  };
}

/** "Kohler, Brizo and Delta": the biggest real brands in a set of products. */
export function topBrands(products: Pick<Product, "brand">[], n = 3): string {
  const count = new Map<string, number>();
  for (const p of products) if (isRealBrand(p.brand)) count.set(p.brand, (count.get(p.brand) ?? 0) + 1);
  const names = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([b]) => b);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

/** True when a listing URL only has the given keys (other filters, sorting and paging are copies of the same page). */
export function onlyParams(sp: Record<string, string | string[] | undefined>, allowed: string[]): boolean {
  return Object.entries(sp).every(([k, v]) => v == null || v === "" || allowed.includes(k));
}
