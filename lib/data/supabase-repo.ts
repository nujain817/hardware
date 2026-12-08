/**
 * Live data store on Supabase (tables in supabase/schema.sql). Server-only: uses the
 * service-role key, so every access rule is enforced in the API layer before calling it.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Account, Enquiry, Order, Product, Settings, StockMap } from "../types.ts";
import { ACCOUNTS_MISSING, type Repo } from "./repo.ts";
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from "../supabase-env.ts";
import { promises as fs } from "node:fs";
import path from "node:path";

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });
  return client;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Database error: ${res.error.message}`);
  return res.data;
}

const PAGE = 1000;

/** Reads a whole table: the first page tells us the row count, then the rest load in parallel. */
async function selectAll<T>(table: string, columns: string): Promise<T[]> {
  const first = await db().from(table).select(columns, { count: "exact" }).order("code").range(0, PAGE - 1);
  const rows = check(first) as T[];
  const total = first.count ?? rows.length;
  if (total <= PAGE) return rows;
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(total / PAGE) - 1 }, (_, i) =>
      db().from(table).select(columns).order("code").range((i + 1) * PAGE, (i + 2) * PAGE - 1),
    ),
  );
  return rows.concat(...rest.map((r) => check(r) as T[]));
}

/**
 * Short-lived memory cache. The catalog and settings change only through the admin (which clears
 * the cache straight away), so pages don't re-download 2,500 products on every visit. The time limit
 * covers a site running on several servers, where another server made the change.
 */
function cached<T>(ttlMs: number, load: () => Promise<T>) {
  let at = 0;
  let value: Promise<T> | null = null;
  return {
    get(): Promise<T> {
      if (!value || Date.now() - at > ttlMs) {
        at = Date.now();
        value = load().catch((e) => {
          value = null;
          throw e;
        });
      }
      return value;
    },
    clear() {
      value = null;
    },
  };
}

const catalogCache = cached(60_000, async () => {
  const rows = await selectAll<{ data: Product; excel_stock: number }>("products", "data, excel_stock");
  const products = rows.map((r) => r.data);
  const stock: StockMap = Object.fromEntries(rows.map((r) => [r.data.code, r.excel_stock]));
  return { products, stock };
});

const settingsCache = cached(60_000, async (): Promise<Settings> => {
  const rows = check(await db().from("settings").select("data").eq("id", 1).limit(1)) as { data: Settings }[];
  if (rows[0]) return rows[0].data;
  // First run before `npm run db:seed`: start from the default settings shipped with the code.
  return JSON.parse(await fs.readFile(path.join(process.cwd(), "data", "settings.json"), "utf8")) as Settings;
});

/** Orders still holding stock (not yet dispatched). Kept for a few seconds only. */
const openOrdersCache = cached(10_000, async () => {
  const rows = check(await db().from("orders").select("data").in("status", ["pending_payment", "placed", "packed"])) as { data: Order }[];
  return rows.map((r) => r.data);
});

export const supabaseRepo: Repo = {
  mode: "live",
  getCatalog() {
    return catalogCache.get();
  },
  async saveCatalog(products, stock) {
    const rows = products.map((p) => ({ code: p.code, data: p, excel_stock: stock[p.code] ?? 0 }));
    try {
      await Promise.all(
        Array.from({ length: Math.ceil(rows.length / 500) }, async (_, i) => {
          check(await db().from("products").upsert(rows.slice(i * 500, (i + 1) * 500), { onConflict: "code" }));
        }),
      );
    } finally {
      catalogCache.clear();
    }
  },
  async getSettings() {
    // A copy, because callers edit it before saving.
    return structuredClone(await settingsCache.get());
  },
  async saveSettings(settings) {
    try {
      check(await db().from("settings").upsert({ id: 1, data: settings }));
    } finally {
      settingsCache.clear();
    }
  },
  listOpenOrders() {
    return openOrdersCache.get();
  },
  async listOrders(filter) {
    let q = db().from("orders").select("data").order("created_at", { ascending: false });
    if (filter?.email) q = q.eq("customer_email", filter.email);
    return (check(await q) as { data: Order }[]).map((r) => r.data);
  },
  async getOrder(id) {
    const rows = check(await db().from("orders").select("data").eq("id", id).limit(1)) as { data: Order }[];
    return rows[0]?.data ?? null;
  },
  async createOrder(order) {
    check(
      await db().from("orders").insert({
        id: order.id,
        number: order.number,
        created_at: order.createdAt,
        status: order.status,
        customer_email: order.customer.email,
        data: order,
      }),
    );
    openOrdersCache.clear();
  },
  async updateOrder(id, patch) {
    const current = await this.getOrder(id);
    if (!current) return null;
    const next = { ...current, ...patch };
    check(await db().from("orders").update({ status: next.status, data: next }).eq("id", id));
    openOrdersCache.clear();
    return next;
  },
  async listEnquiries() {
    const rows = check(await db().from("enquiries").select("data").order("created_at", { ascending: false }).limit(1000)) as { data: Enquiry }[];
    return rows.map((r) => r.data);
  },
  async createEnquiry(e) {
    check(await db().from("enquiries").insert({ id: e.id, created_at: e.createdAt, status: e.status, data: e }));
  },
  async updateEnquiry(id, patch) {
    const rows = check(await db().from("enquiries").select("data").eq("id", id).limit(1)) as { data: Enquiry }[];
    if (!rows[0]) return null;
    const next = { ...rows[0].data, ...patch };
    check(await db().from("enquiries").update({ status: next.status, data: next }).eq("id", id));
    return next;
  },
  async getAccount(email) {
    // Before the accounts table exists (supabase/schema.sql), behave as if nothing is saved yet.
    const res = await db().from("accounts").select("data").eq("email", email).limit(1);
    if (res.error) {
      console.error("Accounts table:", res.error.message);
      return null;
    }
    return (res.data as { data: Account }[])[0]?.data ?? null;
  },
  async saveAccount(a) {
    const res = await db().from("accounts").upsert({ email: a.email, trade_status: a.trade?.status ?? null, updated_at: a.updatedAt, data: a });
    if (res.error) throw new Error(/does not exist|schema cache/i.test(res.error.message) ? ACCOUNTS_MISSING : `Database error: ${res.error.message}`);
  },
  async listTradeAccounts() {
    const res = await db().from("accounts").select("data").not("trade_status", "is", null).limit(2000);
    if (res.error) throw new Error(/does not exist|schema cache/i.test(res.error.message) ? ACCOUNTS_MISSING : `Database error: ${res.error.message}`);
    return (res.data as { data: Account }[]).map((r) => r.data).sort((a, b) => b.trade!.appliedAt.localeCompare(a.trade!.appliedAt));
  },
};
