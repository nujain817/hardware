"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Tells Google Analytics an order was placed, once, on the thank-you page. */
export function TrackPurchase({ id, value, items }: { id: string; value: number; items: { item_id: string; item_name: string; price: number; quantity: number }[] }) {
  useEffect(() => {
    const key = `ga-purchase-${id}`;
    if (sessionStorage.getItem(key)) return;
    const send = () => {
      if (!window.gtag) return false;
      window.gtag("event", "purchase", { transaction_id: id, value, currency: "INR", items });
      sessionStorage.setItem(key, "1");
      return true;
    };
    if (send()) return;
    // Analytics loads after the page; try again shortly.
    const t = setTimeout(send, 2500);
    return () => clearTimeout(t);
  }, [id, value, items]);
  return null;
}
