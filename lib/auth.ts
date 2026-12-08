import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { isLive } from "./data/index.ts";
import { hardenCookie, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase-env.ts";

/** A signed-in customer (or the owner). Phone is the mobile saved on their account, if any. */
export type User = { email: string; name: string; phone?: string };

export const PREVIEW_COOKIE = "preview_user";

/** Supabase client bound to the request cookies (live mode only). */
export async function supabaseAuth() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const c of list) jar.set(c.name, c.value, hardenCookie(c.options));
        } catch {
          // Called from a server component: cookies are refreshed by the next action instead.
        }
      },
    },
  });
}

/** The signed-in person, looked up once per request. */
export const getUser = cache(async (): Promise<User | null> => {
  if (isLive) {
    const { data } = await (await supabaseAuth()).auth.getUser();
    const u = data.user;
    if (!u?.email) return null;
    return { email: u.email.toLowerCase(), name: (u.user_metadata?.full_name as string) || u.email, phone: (u.user_metadata?.phone as string) || "" };
  }
  const raw = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as User;
    return u.email ? u : null;
  } catch {
    return null;
  }
});

/**
 * Admins are the email addresses listed in ADMIN_EMAILS (comma-separated; falls back to OWNER_EMAIL).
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

/** Saves the name and mobile on the signed-in account, so forms fill them in next time. */
export async function saveProfile(user: User, patch: { name?: string; phone?: string }): Promise<void> {
  const next = { ...user, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v)) };
  if (next.name === user.name && next.phone === user.phone) return;
  if (isLive) {
    const { error } = await (await supabaseAuth()).auth.updateUser({ data: { full_name: next.name, phone: next.phone } });
    if (error) console.error("Save profile:", error.message);
    return;
  }
  (await cookies()).set(PREVIEW_COOKIE, JSON.stringify(next), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}
