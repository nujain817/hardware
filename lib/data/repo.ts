import type { Enquiry, Order, OrderStatus, Product, Settings, StockMap } from "../types.ts";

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
  updateOrder(id: string, patch: Partial<Pick<Order, "status" | "paid" | "razorpayOrderId">>): Promise<Order | null>;
  listEnquiries(): Promise<Enquiry[]>;
  createEnquiry(enquiry: Enquiry): Promise<void>;
  updateEnquiry(id: string, patch: Partial<Pick<Enquiry, "status" | "note">>): Promise<Enquiry | null>;
}

export const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "placed", "packed", "dispatched", "delivered", "cancelled"];
