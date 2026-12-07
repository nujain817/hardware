import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isLive } from "../data/index.ts";
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from "../supabase-env.ts";

/**
 * Photos customers attach to the Contact us form. Live: a private Supabase Storage bucket
 * (created automatically the first time). Preview: kept inside the lead as a data: URL.
 */
const BUCKET = "lead-photos";
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const storage = () => createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } }).storage;

/** Checks the file. Returns an error for the customer, or null when it's fine (or there is no file). */
export function photoProblem(file: File | null): string | null {
  if (!file || file.size === 0) return null;
  if (!TYPES[file.type]) return "The photo must be a JPG, PNG or WebP picture.";
  if (file.size > PHOTO_MAX_BYTES) return "The photo is too large. Please choose one under 5 MB.";
  return null;
}

/** Saves the photo and returns what to keep on the lead. Never throws: a lead is never lost over a photo. */
export async function saveLeadPhoto(id: string, file: File | null): Promise<string | undefined> {
  if (!file || file.size === 0 || photoProblem(file)) return undefined;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!isLive) return `data:${file.type};base64,${bytes.toString("base64")}`;
  const path = `${id}.${TYPES[file.type]}`;
  try {
    const put = () => storage().from(BUCKET).upload(path, bytes, { contentType: file.type, upsert: true });
    let { error } = await put();
    if (error && /not found|does not exist/i.test(error.message)) {
      await storage().createBucket(BUCKET, { public: false });
      ({ error } = await put());
    }
    if (error) throw new Error(error.message);
    return `storage:${path}`;
  } catch (err) {
    console.error(`[lead photo] ${id} not saved`, err);
    return undefined;
  }
}

/** A short-lived link for the admin to open the photo. */
export async function leadPhotoUrl(photo: string): Promise<string | null> {
  if (photo.startsWith("data:")) return photo;
  if (!photo.startsWith("storage:")) return null;
  const { data, error } = await storage().from(BUCKET).createSignedUrl(photo.slice(8), 60 * 60);
  if (error) console.error("[lead photo] link failed", error.message);
  return data?.signedUrl ?? null;
}
