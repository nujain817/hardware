import type { Product } from "@/lib/types";
import { hasPhoto } from "@/lib/photos";
import { productTitleWithFinish } from "@/lib/seo";
import { ProductArt } from "./product-art";

/**
 * Product photo. Real photos go in public/products/<PRODUCT CODE>.jpg and the
 * code list in lib/photos.ts; until then an illustration in the product's finish shows.
 */
export function ProductImage({ product, className = "", tone }: { product: Product; className?: string; tone?: "light" | "dark" | "clear" }) {
  if (hasPhoto(product.code)) {
    return (
      <div className={`w-full overflow-hidden bg-stone ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/products/${encodeURIComponent(product.code)}.jpg`} alt={productTitleWithFinish(product)} width={800} height={800} className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" loading="lazy" />
      </div>
    );
  }
  return <ProductArt product={product} tone={tone} className={className} />;
}
