/**
 * Supabase settings from the environment. Takes the current key names
 * (publishable / secret) and the older ones (anon / service_role).
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
/** Public key, safe in the browser: Settings > API Keys > Publishable key. */
export const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
/** Server-only key that bypasses row security: Settings > API Keys > Secret key. Never expose it. */
export const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

/**
 * Sign-in cookies: JavaScript in the page can't read them (httpOnly), they only travel over HTTPS
 * on the live site (secure), and other sites can't send them along with their own forms (sameSite).
 */
export function hardenCookie<T extends object>(options: T | undefined): T & { httpOnly: true; secure: boolean; sameSite: "lax" } {
  return { ...(options ?? ({} as T)), httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" };
}
