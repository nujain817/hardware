"use client";

import Link from "next/link";
import { useCart } from "./cart-context";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="link-line text-bronze">
      Bag ({count})
    </Link>
  );
}
