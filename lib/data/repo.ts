import type { Account, Enquiry, Order, OrderStatus, Product, Settings, StockMap } from "../types.ts";

export type OrderPatch = Partial<Pick<Order, "status" | "paid" | "razorpayOrderId" | "tracking" | "history" | "cancellation" | "refund">>;

/** The only way the rest of the app reads or writes stored data. */
export interface Repo {
  readonly mode: "preview" | "live";
  getCatalog(): Promise<{ products: Product[]; stock: StockMap }>;
  saveCatalog(products: Product[], stock: StockMap): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  listOrders(filter?: { email?: string }): Promise<Order[]>;
  /** Orders not yet dispatched, which still hold stock. */
  listOpenOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  createOrder(order: Order): Promise<void>;
  updateOrder(id: string, patch: OrderPatch): Promise<Order | null>;
  listEnquiries(): Promise<Enquiry[]>;
  createEnquiry(enquiry: Enquiry): Promise<void>;
  updateEnquiry(id: string, patch: Partial<Pick<Enquiry, "status" | "note" | "notifiedAt">>): Promise<Enquiry | null>;
  /** Saved lists and trade details of a signed-in customer (null if none yet). */
  getAccount(email: string): Promise<Account | null>;
  saveAccount(account: Account): Promise<void>;
  /** Accounts that applied for trade prices, newest first. */
  listTradeAccounts(): Promise<Account[]>;
}

export const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "placed", "packed", "dispatched", "delivered", "cancelled"];

/** Error message when supabase/schema.sql hasn't been run since saved lists and trade accounts were added. */
export const ACCOUNTS_MISSING = "ACCOUNTS_TABLE_MISSING";
