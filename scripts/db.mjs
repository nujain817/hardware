/**
 * Live store helpers.
 *   npm run db:check   checks your .env.local keys and the database tables
 *   npm run db:seed    loads settings, products and stock from data/*.json (from the Products Excel)
 * Reads .env.local (then .env) from the project folder.
 */
import { readFileSync, existsSync } from "node:fs";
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

const env = process.env;
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m, fix) => { console.log(`  ✗ ${m}${fix ? `\n      → ${fix}` : ""}`); process.exitCode = 1; };

function keys() {
  console.log("\nKeys in .env.local");
  url ? ok("NEXT_PUBLIC_SUPABASE_URL") : bad("NEXT_PUBLIC_SUPABASE_URL is missing", "Supabase → Connect (top bar) → copy the Project URL");
  pub ? ok("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") : bad("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing", "Supabase → Project Settings → API Keys → Publishable key");
  secret ? ok("SUPABASE_SECRET_KEY") : bad("SUPABASE_SECRET_KEY is missing", "Supabase → Project Settings → API Keys → Secret keys → reveal and copy");
  if (secret && pub && secret === pub) bad("The secret key and publishable key are the same", "Copy the Secret key (starts sb_secret_) into SUPABASE_SECRET_KEY");
  if (pub?.startsWith("sb_secret_")) bad("A secret key is in the publishable slot", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must start with sb_publishable_");
  (env.ADMIN_EMAILS || env.OWNER_EMAIL) ? ok(`Admins: ${env.ADMIN_EMAILS || env.OWNER_EMAIL}`) : bad("ADMIN_EMAILS is empty, so nobody can open the admin", "Add ADMIN_EMAILS=your Google email");
  return Boolean(url && secret);
}

const db = () => createClient(url, secret, { auth: { persistSession: false } });

async function count(table) {
  const { count: n, error } = await db().from(table).select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return n ?? 0;
}

async function check() {
  if (!keys()) return;
  console.log("\nDatabase");
  for (const t of ["products", "settings", "orders", "enquiries"]) {
    try {
      const n = await count(t);
      ok(`table ${t} (${n} rows)`);
      if (t === "products" && n === 0) bad("No products yet", "Run: npm run db:seed   (or upload the Excel in Admin → Daily Excel upload)");
      if (t === "settings" && n === 0) bad("No settings row yet", "Run: npm run db:seed");
    } catch (e) {
      bad(`table ${t}: ${e.message}`, /does not exist|schema cache/i.test(e.message) ? "Run supabase/schema.sql in Supabase → SQL Editor" : /Invalid API key|JWT|401/i.test(e.message) ? "Check SUPABASE_SECRET_KEY" : "");
    }
  }
  console.log(process.exitCode ? "\nFix the ✗ items above, then run npm run db:check again.\n" : "\nAll good. Run npm run dev and sign in with Google.\n");
}

async function seed() {
  if (!keys()) return;
  const read = (f) => JSON.parse(readFileSync(path.join(root, "data", f), "utf8"));
  const settings = read("settings.json");
  const products = read("products.json");
  const stock = read("stock.json");
  const { data: existing, error: e1 } = await db().from("settings").select("id").eq("id", 1);
  if (e1) return bad(`settings: ${e1.message}`, "Run supabase/schema.sql in Supabase → SQL Editor first");
  if (existing.length) ok("Settings already saved (kept as they are)");
  else {
    const { error } = await db().from("settings").insert({ id: 1, data: settings });
    error ? bad(`settings: ${error.message}`) : ok("Default settings saved");
  }
  const rows = products.map((p) => ({ code: p.code, data: p, excel_stock: stock[p.code] ?? 0 }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db().from("products").upsert(rows.slice(i, i + 500), { onConflict: "code" });
    if (error) return bad(`products: ${error.message}`);
  }
  ok(`${rows.length} products and their stock loaded`);
  console.log("\nDone. From now on, upload the morning Excel in Admin → Daily Excel upload.\n");
}

const cmd = process.argv[2];
try {
  if (cmd === "check") await check();
  else if (cmd === "seed") await seed();
  else console.log("Usage: node scripts/db.mjs check|seed");
} catch (e) {
  bad(e.message);
}
