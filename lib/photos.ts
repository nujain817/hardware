/**
 * Real product photos, taken from each brand's own website.
 *
 * data/photo-sources.json lists, per product code, the official image found by
 * matching the code exactly in the brand's catalogue (Delta Faucet Company for
 * Delta and Brizo, Studio Kohler, Duravit India). Products not listed keep the
 * drawn illustration.
 *
 * Pages show /photo/<code>. That route serves the copy kept in the Supabase
 * storage bucket "product-photos"; the first time a photo is asked for, it is
 * fetched from the brand once and saved to the bucket, so shoppers' browsers
 * never load images from the brand sites. `npm run photos:upload` copies them
 * all in one go.
 */
import sources from "../data/photo-sources.json";

export const PHOTO_BUCKET = "product-photos";

export type PhotoSource = { brand: string; url: string };
const SOURCES = sources as Record<string, PhotoSource>;

export function photoSource(code: string): PhotoSource | null {
  return SOURCES[code] ?? null;
}

export function hasPhoto(code: string): boolean {
  return code in SOURCES;
}

/** Site address of the product's photo, or null when it has none. */
export function photoUrl(code: string): string | null {
  return hasPhoto(code) ? `/photo/${encodeURIComponent(code)}` : null;
}

/** File name in the bucket. scripts/photos.mjs uses the same rule. */
export function photoPath(code: string, brand: string): string {
  return `${brand.toLowerCase()}/${code.replace(/[^A-Za-z0-9._-]+/g, "_")}`;
}
