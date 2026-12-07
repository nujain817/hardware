/**
 * Copies the live store's data (orders, enquiries, settings, products and stock) into one file:
 *   npm run db:backup             → backups/store-YYYY-MM-DD.json
 * Reads the same keys as db:check from .env.local, or from the environment (GitHub Actions).
 * Keep backups private: they hold customers' names, phone numbers and addresses.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
for (const f of [".env.local", ".env"]) {
  const p = path.join(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.log("Backup skipped: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY are not set.");
  process.exit(0);
}
const db = createClient(url, secret, { auth: { persistSession: false } });

/** Every row of a table, 1,000 at a time. */
async function all(table, order) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select("*").order(order).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

const backup = {
  takenAt: new Date().toISOString(),
  orders: await all("orders", "created_at"),
  enquiries: await all("enquiries", "created_at"),
  settings: await all("settings", "id"),
  products: await all("products", "code"),
};
const dir = path.join(root, "backups");
mkdirSync(dir, { recursive: true });
const file = path.join(dir, `store-${backup.takenAt.slice(0, 10)}.json`);
writeFileSync(file, JSON.stringify(backup));
console.log(`Saved ${file}: ${backup.orders.length} orders, ${backup.enquiries.length} enquiries, ${backup.products.length} products.`);
