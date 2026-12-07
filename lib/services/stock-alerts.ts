import type { Enquiry, StockMap } from "../types.ts";

/** "Notify me" requests whose product is back in stock and that haven't been told yet. */
export function alertsToSend(enquiries: Enquiry[], stock: StockMap): Enquiry[] {
  return enquiries.filter((e) => e.kind === "notify" && e.code && !e.notifiedAt && e.status === "new" && (stock[e.code] ?? 0) > 0);
}

/** How many people are waiting for each product. */
export function waitingCounts(enquiries: Enquiry[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of enquiries) if (e.kind === "notify" && e.code && !e.notifiedAt && e.status === "new") m.set(e.code, (m.get(e.code) ?? 0) + 1);
  return m;
}
