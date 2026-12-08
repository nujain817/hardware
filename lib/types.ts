/** One row of the product sheet, as written by scripts/import_products.py. */
export type Product = {
  code: string;
  name: string;
  brand: string;
  menu: string;
  category: string;
  subCategory: string;
  series: string | null;
  type: string;
  finish: string;
  finishCode: string | null;
  finishFamily: string;
  mrp: number;
  gstPercent: number;
  tier: "Luxury" | "Premium" | "Popular" | null;
  fragile: boolean;
  alsoNeeds: string[];
  createdAt: string;
  group: string;
  slug: string;
};

/** Stock from the morning Excel, by product code. */
export type StockMap = Record<string, number>;

export type DiscountRule = {
  id: string;
  /** "all": every product. Used for a trade account's discount (never saved in settings). */
  scope: "product" | "category" | "brand" | "all";
  /** Product code, category name or brand name. */
  target: string;
  kind: "percent" | "amount";
  value: number;
  active: boolean;
};

export type DeliveryMethod = "pickup" | "local" | "courier";

export type DeliverySettings = {
  /** PIN codes that count as "nearby" for local delivery. */
  localPins: string[];
  /** Default fee per item, by category, for local and courier delivery (rupees). */
  categoryFees: Record<string, { local: number; courier: number }>;
  /** Overrides for single products, by product code. */
  productFees: Record<string, { local: number; courier: number }>;
  defaultFee: { local: number; courier: number };
  /** Orders at or above this total get free delivery. 0 = off. */
  freeAbove: number;
  courierEnabled: boolean;
};

export type CategorySetting = {
  /** Menu group this category shows under. */
  menu: string;
  hidden: boolean;
};

export type Settings = {
  discounts: DiscountRule[];
  delivery: DeliverySettings;
  categories: Record<string, CategorySetting>;
  menuOrder: string[];
  /** Products removed in a daily upload: kept for old orders, hidden from the store. */
  hiddenCodes: string[];
};

export type CartLine = { code: string; qty: number };

export type OrderStatus = "pending_payment" | "placed" | "packed" | "dispatched" | "delivered" | "cancelled";

export type OrderLine = {
  code: string;
  name: string;
  finish: string;
  qty: number;
  mrp: number;
  unitPrice: number;
  deliveryFee: number;
};

export type Order = {
  id: string;
  number: string;
  createdAt: string;
  status: OrderStatus;
  payment: "online" | "cod";
  paid: boolean;
  razorpayOrderId?: string;
  customer: { email: string; name: string; phone: string };
  address: { line1: string; line2?: string; city: string; state: string; pin: string };
  gstin?: string;
  delivery: DeliveryMethod;
  lines: OrderLine[];
  subtotal: number;
  deliveryTotal: number;
  total: number;
  /** Courier and tracking number, added by the store when the order is dispatched. */
  tracking?: OrderTracking;
  /** Every status change, oldest first. Older orders may not have it. */
  history?: OrderEvent[];
  /** Why the order was cancelled, and by whom. */
  cancellation?: { by: "customer" | "store"; reason: string; at: string };
  /** Money returned to the customer (online payments). */
  refund?: OrderRefund;
};

export type OrderTracking = { courier: string; number: string; url?: string };
export type OrderEvent = { status: OrderStatus; at: string; by: "customer" | "store" | "system"; note?: string };
export type OrderRefund = { amount: number; method: string; reference: string; at: string };

export type QuoteLine = { code: string; name: string; brand: string; finish: string; qty: number; mrp: number; price: number; inStock: boolean };

export type EnquiryStatus = "new" | "contacted" | "closed";

/** A customer asking for a product they couldn't find on the site. */
export type Enquiry = {
  id: string;
  number: string;
  createdAt: string;
  status: EnquiryStatus;
  name: string;
  phone: string;
  email: string;
  city: string;
  lookingFor: string;
  brand: string;
  quantity: string;
  details: string;
  /** Product code or search text the customer came from, if any. */
  source: string;
  /** Owner's private note. */
  note: string;
  /** "notify": asked to be told when an out-of-stock product is back. "quote": sent their bag for a price quote. */
  kind?: "enquiry" | "notify" | "quote" | "trade";
  /** For "quote": the products asked for, priced when the request was sent. */
  items?: QuoteLine[];
  /** For "quote": delivery PIN code and the total at the prices shown on the site (incl. GST, before delivery). */
  pin?: string;
  estimate?: number;
  /** Quote from an approved trade account: company and its discount, for the owner. */
  trade?: { company: string; discount: number };
  /** Email of the signed-in account that sent it, if any. */
  account?: string;
  /** Contact us: a photo the customer attached ("storage:<path>" in Supabase Storage, or a data: URL in preview). */
  photo?: string;
  /** How the customer would like to hear back. */
  contactBy?: "call" | "whatsapp" | "email";
  /** For "notify": the product code, and when the back-in-stock email went out. */
  code?: string;
  notifiedAt?: string;
};

/** A product list a signed-in customer saved, e.g. "Master bath". */
export type SavedList = { id: string; name: string; lines: CartLine[]; updatedAt: string };

export type TradeStatus = "pending" | "approved" | "rejected";

/** An architect, designer, builder or contractor asking for trade prices. */
export type TradeApplication = {
  status: TradeStatus;
  company: string;
  profession: string;
  city: string;
  gstin: string;
  website: string;
  appliedAt: string;
  /** Percent off MRP on every product, set by the owner when approving. */
  discount: number;
  decidedAt?: string;
};

/** What the store keeps about a signed-in customer, besides their login. */
export type Account = {
  email: string;
  name: string;
  phone: string;
  lists: SavedList[];
  trade?: TradeApplication;
  updatedAt: string;
};
