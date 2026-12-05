"use client";
import { useState, type ReactNode } from "react";

/** The brand photo; if it can't load, shows the fallback (the drawn illustration) instead. */
export function BrandPhoto({ src, alt, className, fallback }: { src: string; alt: string; className: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <div className={`w-full overflow-hidden bg-white ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={800} height={800} onError={() => setFailed(true)} className="w-full h-full object-contain p-[8%] transition-transform duration-700 ease-out group-hover:scale-[1.04]" loading="lazy" />
    </div>
  );
}
