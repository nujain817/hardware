"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isLive } from "@/lib/data";
import { PREVIEW_COOKIE, supabaseAuth } from "@/lib/auth";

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
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { data, error } = await (await supabaseAuth()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/login?next=${encodeURIComponent(next)}&error=google`);
  redirect(data.url);
}

export async function signOut() {
  if (isLive) await (await supabaseAuth()).auth.signOut();
  else (await cookies()).delete(PREVIEW_COOKIE);
  redirect("/");
}
