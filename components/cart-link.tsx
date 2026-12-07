"use client";

import Link from "next/link";
import { useCart } from "./cart-context";
import { QUOTE_MODE } from "@/lib/store-config";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="link-line text-bronze">
      {QUOTE_MODE ? "Quote" : "Bag"} ({count})
    </Link>
  );
}
