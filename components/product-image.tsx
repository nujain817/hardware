import type { Product } from "@/lib/types";
import { photoUrl } from "@/lib/photos";
import { productTitleWithFinish } from "@/lib/seo";
import { ProductArt } from "./product-art";
import { BrandPhoto } from "./brand-photo";

/**
 * The brand's own product photo (see lib/photos.ts), shown whole on white since
 * brand photos are cut-outs. Products without one, or whose photo fails to load,
 * show an illustration in the product's finish instead.
 */
export function ProductImage({ product, className = "", tone, cutout = false }: { product: Product; className?: string; tone?: "light" | "dark" | "clear"; cutout?: boolean }) {
  const art = <ProductArt product={product} tone={tone} className={className} />;
  const src = photoUrl(product.code);
  if (!src) return art;
  return <BrandPhoto src={src} alt={productTitleWithFinish(product)} className={className} fallback={art} cutout={cutout} />;
}
