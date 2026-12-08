"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/types";

type Cart = {
  lines: CartLine[];
  count: number;
  ready: boolean;
  add: (code: string, qty?: number) => void;
  setQty: (code: string, qty: number) => void;
  remove: (code: string) => void;
  clear: () => void;
  /** Swaps the whole list, e.g. for a saved project list. */
  replace: (lines: CartLine[]) => void;
};

const KEY = "cart:v1";
const CartCtx = createContext<Cart | null>(null);

function read(): CartLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((l) => typeof l?.code === "string" && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setLines(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((next: CartLine[]) => {
    setLines(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: the cart still works for this visit.
    }
  }, []);

  const value = useMemo<Cart>(
    () => ({
      lines,
      ready,
      count: lines.reduce((t, l) => t + l.qty, 0),
      add: (code, qty = 1) => {
        const cur = read();
        const hit = cur.find((l) => l.code === code);
        save(hit ? cur.map((l) => (l.code === code ? { ...l, qty: l.qty + qty } : l)) : [...cur, { code, qty }]);
      },
      setQty: (code, qty) => save(read().map((l) => (l.code === code ? { ...l, qty: Math.max(1, qty) } : l))),
      remove: (code) => save(read().filter((l) => l.code !== code)),
      clear: () => save([]),
      replace: (next) => save(next.filter((l) => l.qty > 0)),
    }),
    [lines, ready, save],
  );

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart(): Cart {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
