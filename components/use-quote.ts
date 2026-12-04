"use client";

import { useEffect, useState } from "react";
import type { CartLine } from "@/lib/types";

export type QuoteItem =
  | { code: string; qty: number; available: false }
  | { code: string; qty: number; available: true; name: string; brand: string; finish: string; finishFamily: string; menu: string; category: string; subCategory: string; slug: string; mrp: number; price: number; stock: number; alsoNeeds: string[] };
export type Quote = {
  items: QuoteItem[];
  subtotal: number;
  delivery: { method: "pickup" | "local" | "courier"; label: string; fee: number; available: boolean; note?: string }[] | null;
};

/** Asks the server to price the cart whenever it (or the PIN) changes. */
export function useQuote(lines: CartLine[], ready: boolean, pin = "") {
  const [quote, setQuote] = useState<Quote | null>(null);
  const key = JSON.stringify(lines) + pin;
  useEffect(() => {
    if (!ready) return;
    const ctrl = new AbortController();
    fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines, pin }), signal: ctrl.signal })
      .then((r) => r.json())
      .then(setQuote)
      .catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return quote;
}

export const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
