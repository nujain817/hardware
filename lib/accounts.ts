import "server-only";
import { cache } from "react";
import { repo } from "./data/index.ts";
import { getUser, type User } from "./auth.ts";
import type { Account, DiscountRule } from "./types.ts";

/** The signed-in customer's saved lists and trade details, once per request. */
export const currentAccount = cache(async (): Promise<{ user: User | null; account: Account | null }> => {
  let user: User | null = null;
  try {
    user = await getUser();
  } catch {
    // No request (build time): nobody is signed in.
    return { user: null, account: null };
  }
  if (!user) return { user, account: null };
  try {
    return { user, account: await repo.getAccount(user.email) };
  } catch (err) {
    console.error("Account:", err);
    return { user, account: null };
  }
});

export function blankAccount(user: User): Account {
  return { email: user.email, name: user.name.includes("@") ? "" : user.name, phone: user.phone ?? "", lists: [], updatedAt: new Date().toISOString() };
}

/** Approved trade account: its percent off MRP. Otherwise 0. */
export function tradeDiscount(account: Account | null): number {
  return account?.trade?.status === "approved" ? Math.max(0, Math.min(90, account.trade.discount)) : 0;
}

/** The trade discount as a price rule that covers every product. */
export function tradeRule(account: Account | null): DiscountRule[] {
  const pct = tradeDiscount(account);
  return pct > 0 ? [{ id: "trade", scope: "all", target: "", kind: "percent", value: pct, active: true }] : [];
}
