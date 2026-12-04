"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./cart-context";

export function BuyBox({ code, max }: { code: string; max: number }) {
  const { add, lines } = useCart();
  const router = useRouter();
  const inCart = lines.find((l) => l.code === code)?.qty ?? 0;
  const room = Math.max(0, max - inCart);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  if (max <= 0)
    return (
      <div className="border border-line bg-sand p-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">Currently out of stock. We can usually order it in for you.</p>
        <Link href={`/enquiry?product=${encodeURIComponent(code)}`} className="btn">Enquire about this piece</Link>
      </div>
    );
  const q = Math.min(qty, Math.max(1, room));
  return (
    <div className="flex flex-wrap gap-3 items-stretch">
      <div className="flex border border-line bg-white">
        <button type="button" aria-label="Fewer" className="qty-btn" disabled={q <= 1} onClick={() => setQty(Math.max(1, q - 1))}>−</button>
        <span className="w-10 grid place-items-center" aria-live="polite">{q}</span>
        <button type="button" aria-label="More" className="qty-btn" onClick={() => setQty(Math.min(room, q + 1))} disabled={q >= room}>+</button>
      </div>
      <button type="button" className="btn flex-1" disabled={room <= 0}
        onClick={() => { add(code, q); setAdded(true); setTimeout(() => setAdded(false), 2000); }}>
        {room <= 0 ? "All stock is in your bag" : added ? "Added to bag" : "Add to bag"}
      </button>
      <button type="button" className="btn btn-outline flex-1" disabled={room <= 0}
        onClick={() => { add(code, q); router.push("/checkout"); }}>
        Buy now
      </button>
      {room > 0 && q >= room && max > 1 && <p className="w-full text-[11px] text-bronze -mt-1">{inCart ? `${inCart} already in your bag. ` : ""}Only {max} in stock.</p>}
    </div>
  );
}
