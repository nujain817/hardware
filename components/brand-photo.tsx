"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * The brand photo; if it can't load, shows the fallback (the drawn illustration) instead.
 * `cutout` drops the photo's white studio background (an SVG filter turns near-white
 * pixels transparent), so the piece floats on a dark banner with its backdrop showing through.
 */
export function BrandPhoto({ src, alt, className, fallback, cutout = false }: { src: string; alt: string; className: string; fallback: ReactNode; cutout?: boolean }) {
  const [failed, setFailed] = useState(false);
  const id = `knockout${useId().replace(/[^A-Za-z0-9]/g, "")}`;
  const ref = useRef<HTMLImageElement>(null);
  // A photo that failed before the page became interactive never fires onError, so check once here.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) return <>{fallback}</>;
  return (
    <div className={`w-full overflow-hidden ${cutout ? "" : "bg-white"} ${className}`}>
      {cutout && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id={id} colorInterpolationFilters="sRGB">
            {/* alpha = 1 where the pixel has colour, fading to 0 as it nears pure white */}
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -4 -4 -4 11.6 0" />
          </filter>
        </svg>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt={alt}
        width={800}
        height={800}
        onError={() => setFailed(true)}
        style={cutout ? { filter: `url(#${id}) drop-shadow(0 18px 24px rgba(0,0,0,.45))` } : undefined}
        className="w-full h-full object-contain p-[8%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        loading="lazy"
      />
    </div>
  );
}
