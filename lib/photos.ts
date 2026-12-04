/**
 * Product codes that have a photo at public/products/<CODE>.jpg.
 * Add codes here as photos arrive (or replace with a storage bucket later).
 */
const PHOTOS = new Set<string>([]);

export function hasPhoto(code: string): boolean {
  return PHOTOS.has(code);
}
