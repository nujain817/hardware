/**
 * Product photos from the brands' own websites.
 *
 *   npm run photos:upload            copy every photo listed in data/photo-sources.json from the
 *                                    brand into the Supabase storage bucket "product-photos"
 *                                    (the site also does this by itself the first time a photo is viewed)
 *   npm run photos:upload -- --force copy again even if the bucket already has the photo
 *
 * data/photo-sources.json was built by matching each product code exactly against the
 * brand's own catalogue (Delta Faucet Company for Delta and Brizo, Kohler, Duravit).
 * Products with no confident match are not listed and keep the drawn illustration.
 * Reads .env.local (then .env): NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.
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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local (run npm run db:check).");
  process.exit(1);
}

const BUCKET = "product-photos";
const force = process.argv.includes("--force");
const sources = JSON.parse(readFileSync(path.join(root, "data", "photo-sources.json"), "utf8"));
const db = createClient(url, secret, { auth: { persistSession: false } });
// Same rule as photoPath() in lib/photos.ts.
const fileFor = (code, brand) => `${brand.toLowerCase()}/${code.replace(/[^A-Za-z0-9._-]+/g, "_")}`;

// A public bucket: anyone can view the photos, only the secret key can change them.
const { data: buckets, error: listErr } = await db.storage.listBuckets();
if (listErr) throw new Error(`Supabase storage: ${listErr.message}`);
if (!buckets.some((b) => b.name === BUCKET)) {
  const { error } = await db.storage.createBucket(BUCKET, { public: true });
  if (error) throw new Error(`Could not create bucket ${BUCKET}: ${error.message}`);
  console.log(`Created public bucket "${BUCKET}"`);
}

// Skip photos already in the bucket (unless --force).
const have = new Set();
if (!force) {
  for (const brand of new Set(Object.values(sources).map((s) => s.brand.toLowerCase()))) {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.storage.from(BUCKET).list(brand, { limit: 1000, offset });
      if (error || !data?.length) break;
      for (const f of data) have.add(`${brand}/${f.name}`);
      if (data.length < 1000) break;
    }
  }
}
const todo = Object.entries(sources).filter(([code, s]) => !have.has(fileFor(code, s.brand)));
console.log(`${Object.keys(sources).length} products have a brand photo; ${todo.length} to copy.`);

const failed = [];
let n = 0;
async function one([code, src]) {
  try {
    const res = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "image/*" } });
    const type = (res.headers.get("content-type") || "").split(";")[0].trim();
    if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
    const body = Buffer.from(await res.arrayBuffer());
    const { error } = await db.storage.from(BUCKET).upload(fileFor(code, src.brand), body, { contentType: type, upsert: true, cacheControl: "31536000" });
    if (error) throw new Error(error.message);
  } catch (e) {
    failed.push(`${code}: ${e.message}`);
  }
  if (++n % 100 === 0) console.log(`  ${n}/${todo.length}`);
}

let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (i < todo.length) await one(todo[i++]); }));
console.log(`Done: ${todo.length - failed.length} photos copied to Supabase.`);
if (failed.length) {
  console.log(`${failed.length} could not be copied (the site fetches them on first view instead):`);
  for (const f of failed) console.log(`  ${f}`);
}
