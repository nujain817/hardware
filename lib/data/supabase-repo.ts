/**
 * Live data store on Supabase (tables in supabase/schema.sql). Server-only: uses the
 * service-role key, so every access rule is enforced in the API layer before calling it.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Enquiry, Order, Product, Settings, StockMap } from "../types.ts";
import type { Repo } from "./repo.ts";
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

async function selectAll<T>(table: string, columns: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const rows = check(await db().from(table).select(columns).range(from, from + PAGE - 1)) as T[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

export const supabaseRepo: Repo = {
  mode: "live",
  async getCatalog() {
    const rows = await selectAll<{ data: Product; excel_stock: number }>("products", "data, excel_stock");
    const products = rows.map((r) => r.data);
    const stock: StockMap = Object.fromEntries(rows.map((r) => [r.data.code, r.excel_stock]));
    return { products, stock };
  },
  async saveCatalog(products, stock) {
    const rows = products.map((p) => ({ code: p.code, data: p, excel_stock: stock[p.code] ?? 0 }));
    for (let i = 0; i < rows.length; i += 500) {
      check(await db().from("products").upsert(rows.slice(i, i + 500), { onConflict: "code" }));
    }
  },
  async getSettings() {
    const rows = check(await db().from("settings").select("data").eq("id", 1).limit(1)) as { data: Settings }[];
    if (rows[0]) return rows[0].data;
    // First run before `npm run db:seed`: start from the default settings shipped with the code.
    return JSON.parse(await fs.readFile(path.join(process.cwd(), "data", "settings.json"), "utf8")) as Settings;
  },
  async saveSettings(settings) {
    check(await db().from("settings").upsert({ id: 1, data: settings }));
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
  },
  async updateOrder(id, patch) {
    const current = await this.getOrder(id);
    if (!current) return null;
    const next = { ...current, ...patch };
    check(await db().from("orders").update({ status: next.status, data: next }).eq("id", id));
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
};
