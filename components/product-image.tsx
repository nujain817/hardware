import type { Product } from "@/lib/types";

/**
 * Product photo. Real photos go in public/products/<PRODUCT CODE>.jpg and the
 * code list in lib/photos.ts; until then a placeholder in the product's finish shows.
 */
import { hasPhoto } from "@/lib/photos";
import { FINISH_SWATCH } from "@/lib/services/catalog";

export function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  if (hasPhoto(product.code)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/products/${encodeURIComponent(product.code)}.jpg`} alt={product.name} className={`w-full object-cover bg-stone ${className}`} loading="lazy" />
    );
  }
  return (
    <div className={`w-full bg-stone grid place-items-center relative overflow-hidden ${className}`} role="img" aria-label={`${product.name}, photo coming soon`}>
      <span className="w-16 h-16 rounded-full opacity-90" style={{ background: FINISH_SWATCH[product.finishFamily] ?? FINISH_SWATCH.Other }} />
      <span className="absolute bottom-3 text-[11px] tracking-[0.15em] uppercase text-muted">Photo coming soon</span>
    </div>
  );
}
