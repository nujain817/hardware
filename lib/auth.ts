import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { isLive } from "./data/index.ts";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase-env.ts";

export type User = { email: string; name: string };

export const PREVIEW_COOKIE = "preview_user";

/** Supabase client bound to the request cookies (live mode only). */
export async function supabaseAuth() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const c of list) jar.set(c.name, c.value, c.options);
        } catch {
          // Called from a server component: cookies are refreshed by the next action instead.
        }
      },
    },
  });
}

export async function getUser(): Promise<User | null> {
  if (isLive) {
    const { data } = await (await supabaseAuth()).auth.getUser();
    const u = data.user;
    if (!u?.email) return null;
    return { email: u.email.toLowerCase(), name: (u.user_metadata?.full_name as string) || u.email };
  }
  const raw = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as User;
    return u.email ? u : null;
  } catch {
    return null;
  }
}

/**
 * Admins are the Google accounts listed in ADMIN_EMAILS (comma-separated; falls back to OWNER_EMAIL).
 * With neither set, nobody is an admin, in preview and live alike.
 */
export function isAdmin(user: User | null): boolean {
  if (!user) return false;
  const list = (process.env.ADMIN_EMAILS || process.env.OWNER_EMAIL || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!list.length) return false;
  return list.includes(user.email.toLowerCase());
}
