"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isLive } from "@/lib/data";
import { createClient } from "@supabase/supabase-js";
import { PREVIEW_COOKIE, supabaseAuth } from "@/lib/auth";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase-env";

/** Only same-site paths, so the login page can't be used to send people elsewhere. */
function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "/";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  if (!isLive) {
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const name = String(form.get("name") ?? "").trim() || email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`/login?next=${encodeURIComponent(next)}&error=email`);
    (await cookies()).set(PREVIEW_COOKIE, JSON.stringify({ email, name }), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
    redirect(next);
  }
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? (h.get("host")?.startsWith("localhost") ? "http" : "https")}://${h.get("host")}`;
  const { data, error } = await (await supabaseAuth()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/login?next=${encodeURIComponent(next)}&error=google`);
  redirect(data.url);
}

/**
 * Live store: emails a one-time sign-in link. It uses the "implicit" flow so the link works
 * even when opened in another browser or the mail app (no code-verifier cookie needed).
 * It lands on /auth/confirm, which reads the session from the link and saves it.
 */
export async function signInWithEmail(form: FormData) {
  const next = safeNext(form.get("next"));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const back = (q: string) => redirect(`/login?next=${encodeURIComponent(next)}&${q}`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("error=email");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? (h.get("host")?.startsWith("localhost") ? "http" : "https")}://${h.get("host")}`;
  const mailer = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false } });
  const { error } = await mailer.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`, shouldCreateUser: true },
  });
  if (error) {
    console.error("Email sign-in:", error.message);
    back(/rate|too many|seconds/i.test(error.message) ? "error=rate" : "error=send");
  }
  back(`sent=${encodeURIComponent(email)}`);
}

export async function signOut() {
  if (isLive) await (await supabaseAuth()).auth.signOut();
  else (await cookies()).delete(PREVIEW_COOKIE);
  redirect("/");
}
