/**
 * Live store helpers.
 *   npm run db:check   checks your .env.local keys and the database tables
 *   npm run db:seed    saves the store settings (menu, categories, delivery). No products:
 *                      those come only from your Excel upload in Admin.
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
  if (url && !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) bad(`NEXT_PUBLIC_SUPABASE_URL looks wrong: ${url}`, "It should be just https://<project-id>.supabase.co (from Supabase → Connect), with nothing after .co");
  if (secret && !/^(sb_secret_|eyJ)/.test(secret)) bad("SUPABASE_SECRET_KEY doesn't look like a secret key", "It should start with sb_secret_");
  if (pub && !/^(sb_publishable_|eyJ)/.test(pub)) bad("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY doesn't look like a publishable key", "It should start with sb_publishable_");
  (env.ADMIN_EMAILS || env.OWNER_EMAIL) ? ok(`Admins: ${env.ADMIN_EMAILS || env.OWNER_EMAIL}`) : bad("ADMIN_EMAILS is empty, so nobody can open the admin", "Add ADMIN_EMAILS=your email address");
  return Boolean(url && secret);
}

const db = () => createClient(url, secret, { auth: { persistSession: false } });

// A normal GET (not HEAD), so Supabase sends back the real error text.
async function count(table) {
  const { count: n, error, status } = await db().from(table).select("*", { count: "exact" }).limit(1);
  if (error) {
    const detail = [...new Set([error.message, error.details, error.hint, error.code].filter(Boolean).map((x) => String(x).split("\n")[0]))].join(" | ");
    throw new Error(`${detail || "no details"} (HTTP ${status})`);
  }
  return n ?? 0;
}

const GRANT_FIX = "In Supabase → SQL Editor run: grant usage on schema public to service_role; grant select, insert, update, delete on products, settings, orders, enquiries to service_role;";

function fixFor(msg) {
  if (/permission denied|42501/i.test(msg)) return GRANT_FIX;
  if (/does not exist|schema cache|PGRST205|42P01|HTTP 404/i.test(msg)) return "The tables aren't in this Supabase project. Check the URL in .env.local is the same project where you ran supabase/schema.sql, then run it again in SQL Editor";
  if (/Invalid API key|JWT|HTTP 401|HTTP 403|unregistered/i.test(msg)) return "Supabase rejected the key. Copy SUPABASE_SECRET_KEY again from Project Settings → API Keys → Secret keys (starts sb_secret_)";
  if (/fetch failed|ENOTFOUND|EAI_AGAIN|ECONN|certificate/i.test(msg)) return "Couldn't reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL and your internet connection";
  return "";
}

async function check() {
  if (!keys()) return;
  console.log("\nDatabase");
  for (const t of ["products", "settings", "orders", "enquiries"]) {
    try {
      const n = await count(t);
      ok(`table ${t} (${n} rows)`);
      if (t === "products" && n === 0) bad("No products yet", "Upload your Products Excel in Admin → Daily Excel upload");
      if (t === "settings" && n === 0) bad("No settings row yet", "Run: npm run db:seed");
    } catch (e) {
      const msg = [e.message, e.cause?.code, e.cause?.message].filter(Boolean).join(" ");
      bad(`table ${t}: ${msg}`, fixFor(msg));
    }
  }
  console.log(process.exitCode ? "\nFix the ✗ items above, then run npm run db:check again.\n" : "\nAll good. Run npm run dev and sign in with your email.\n");
}

async function seed() {
  if (!keys()) return;
  const read = (f) => JSON.parse(readFileSync(path.join(root, "data", f), "utf8"));
  const settings = read("settings.json");
  const { data: existing, error: e1 } = await db().from("settings").select("id").eq("id", 1);
  if (e1) return bad(`settings: ${e1.message}`, /permission denied|42501/i.test(e1.message) ? GRANT_FIX : "Run supabase/schema.sql in Supabase → SQL Editor first");
  if (existing.length) ok("Settings already saved (kept as they are)");
  else {
    const { error } = await db().from("settings").insert({ id: 1, data: settings });
    error ? bad(`settings: ${error.message}`) : ok("Default settings saved");
  }
  console.log("\nDone. Now sign in and upload your Products Excel in Admin → Daily Excel upload.\n");
}

const cmd = process.argv[2];
try {
  if (cmd === "check") await check();
  else if (cmd === "seed") await seed();
  else console.log("Usage: node scripts/db.mjs check|seed");
} catch (e) {
  bad(e.message);
}
