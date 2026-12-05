import { createClient } from "@supabase/supabase-js";
import { PHOTO_BUCKET, photoPath, photoSource } from "@/lib/photos";
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from "@/lib/supabase-env";

/**
 * A product's brand photo. Serves the copy in the Supabase bucket; if there is
 * none yet, fetches it from the brand once, saves it to the bucket and serves it.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const src = photoSource(code);
  if (!src) return new Response("No photo", { status: 404 });
  const path = photoPath(code, src.brand);

  if (SUPABASE_URL) {
    const stored = `${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
    const head = await fetch(stored, { method: "HEAD", cache: "no-store" }).catch(() => null);
    if (head?.ok) {
      return new Response(null, { status: 308, headers: { Location: stored, "Cache-Control": "public, max-age=86400" } });
    }
  }

  const res = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "image/*" }, cache: "no-store" }).catch(() => null);
  const type = (res?.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!res?.ok || !type.startsWith("image/")) return new Response("Photo unavailable", { status: 502 });
  const body = new Uint8Array(await res.arrayBuffer());

  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
    let { error } = await db.storage.from(PHOTO_BUCKET).upload(path, body, { contentType: type, upsert: true, cacheControl: "31536000" });
    if (error && /bucket not found/i.test(error.message)) {
      await db.storage.createBucket(PHOTO_BUCKET, { public: true });
      ({ error } = await db.storage.from(PHOTO_BUCKET).upload(path, body, { contentType: type, upsert: true, cacheControl: "31536000" }));
    }
    if (error) console.error(`photo ${code}: could not save to storage: ${error.message}`);
  }

  return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
}
