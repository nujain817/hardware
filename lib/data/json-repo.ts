/**
 * Preview data store: starts from the JSON files in /data and keeps changes in memory,
 * also saving them to .data/store.json when the disk is writable (local development).
 * Hosted previews reset when the server restarts. Use Supabase for the live store.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Account, Enquiry, Order, Product, Settings, StockMap } from "../types.ts";
import type { Repo } from "./repo.ts";

type State = { products: Product[]; stock: StockMap; settings: Settings; orders: Order[]; enquiries?: Enquiry[]; accounts?: Record<string, Account> };

const DATA = path.join(process.cwd(), "data");
const SAVE = path.join(process.cwd(), ".data", "store.json");

// Kept on globalThis: Next.js can load this file more than once (pages, API routes and form
// actions are bundled separately), and every copy must share the same preview data.
const shared = globalThis as typeof globalThis & { __previewStore?: Promise<State> };

async function load(): Promise<State> {
  try {
    return JSON.parse(await fs.readFile(SAVE, "utf8")) as State;
  } catch {
    const read = async <T,>(f: string) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8")) as T;
    return {
      products: await read<Product[]>("products.json"),
      stock: await read<StockMap>("stock.json"),
      settings: await read<Settings>("settings.json"),
      orders: [],
      enquiries: [],
    };
  }
}

async function persist(s: State) {
  try {
    await fs.mkdir(path.dirname(SAVE), { recursive: true });
    await fs.writeFile(SAVE, JSON.stringify(s));
  } catch {
    // Read-only disk (hosted preview): keep in memory only.
  }
}

const get = () => (shared.__previewStore ??= load());
const clone = <T,>(v: T): T => structuredClone(v);

export const jsonRepo: Repo = {
  mode: "preview",
  async getCatalog() {
    const s = await get();
    return { products: s.products, stock: s.stock };
  },
  async saveCatalog(products, stock) {
    const s = await get();
    s.products = products;
    s.stock = stock;
    await persist(s);
  },
  async getSettings() {
    return clone((await get()).settings);
  },
  async saveSettings(settings) {
    const s = await get();
    s.settings = clone(settings);
    await persist(s);
  },
  async listOpenOrders() {
    const s = await get();
    return clone(s.orders.filter((o) => ["pending_payment", "placed", "packed"].includes(o.status)));
  },
  async listOrders(filter) {
    const s = await get();
    return clone(s.orders.filter((o) => !filter?.email || o.customer.email === filter.email)).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  },
  async getOrder(id) {
    const o = (await get()).orders.find((x) => x.id === id);
    return o ? clone(o) : null;
  },
  async createOrder(order) {
    const s = await get();
    s.orders.push(clone(order));
    await persist(s);
  },
  async updateOrder(id, patch) {
    const s = await get();
    const o = s.orders.find((x) => x.id === id);
    if (!o) return null;
    Object.assign(o, patch);
    await persist(s);
    return clone(o);
  },
  async listEnquiries() {
    const s = await get();
    return clone(s.enquiries ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async createEnquiry(enquiry) {
    const s = await get();
    (s.enquiries ??= []).push(clone(enquiry));
    await persist(s);
  },
  async updateEnquiry(id, patch) {
    const s = await get();
    const e = (s.enquiries ?? []).find((x) => x.id === id);
    if (!e) return null;
    Object.assign(e, patch);
    await persist(s);
    return clone(e);
  },
  async getAccount(email) {
    const a = (await get()).accounts?.[email];
    return a ? clone(a) : null;
  },
  async saveAccount(account) {
    const s = await get();
    (s.accounts ??= {})[account.email] = clone(account);
    await persist(s);
  },
  async listTradeAccounts() {
    const s = await get();
    return clone(Object.values(s.accounts ?? {}).filter((a) => a.trade)).sort((a, b) => b.trade!.appliedAt.localeCompare(a.trade!.appliedAt));
  },
};
