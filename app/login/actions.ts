"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { isLive } from "@/lib/data";
import { PREVIEW_COOKIE, supabaseAuth } from "@/lib/auth";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase-env";
import { clearFailedSignIns, isLockedOut, recordFailedSignIn, tooMany } from "@/lib/rate-limit";
import { passwordProblem } from "@/lib/passwords";

/** Only same-site paths, so the login page can't be used to send people elsewhere. */
function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "/";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Indian mobile, kept as 10 digits. Empty when it isn't one. */
function normalPhone(v: string): string {
  const d = v.replace(/[\s-]/g, "").replace(/^(\+?91)(?=[6-9]\d{9}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : "";
}

function fields(form: FormData) {
  return {
    next: safeNext(form.get("next")),
    email: String(form.get("email") ?? "").trim().toLowerCase(),
    password: String(form.get("password") ?? ""),
    name: String(form.get("name") ?? "").trim(),
    phone: normalPhone(String(form.get("phone") ?? "")),
  };
}

/** Back to the login page in a given mode, keeping the email (never the password). */
function back(mode: string, next: string, extra: Record<string, string>): never {
  const q = new URLSearchParams({ mode, next, ...extra });
  redirect(`/login?${q}`);
}

async function origin() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

/**
 * A client for emails Supabase sends (confirm sign-up, reset password). The "implicit" flow puts the
 * session in the link itself, so it works in whichever browser opens the email. /auth/confirm finishes it.
 */
const mailer = () => createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false } });

function friendly(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return "wrong";
  if (/not confirmed/i.test(msg)) return "unconfirmed";
  if (/already registered|already exists/i.test(msg)) return "exists";
  if (/rate|too many|seconds/i.test(msg)) return "rate";
  if (/password/i.test(msg)) return "weak";
  return "failed";
}

/** Preview only: a demo sign-in with any name and email (no real accounts). */
export async function signInPreview(form: FormData) {
  const { next, email, name, phone } = fields(form);
  if (isLive) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!EMAIL.test(email)) back("signin", next, { error: "email" });
  (await cookies()).set(PREVIEW_COOKIE, JSON.stringify({ email, name: name || email, phone }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect(next);
}

export async function signIn(form: FormData) {
  const { next, email, password } = fields(form);
  if (!EMAIL.test(email)) back("signin", next, { error: "email", email });
  if (!password) back("signin", next, { error: "wrong", email });
  // Slow down password guessing: per visitor, and per account after 5 wrong passwords.
  if (await tooMany("signin", 20, 15 * 60 * 1000)) back("signin", next, { error: "rate", email });
  if (isLockedOut(email)) back("signin", next, { error: "locked", email });
  const { error } = await (await supabaseAuth()).auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Sign in:", error.message);
    const code = friendly(error.message);
    if (code === "wrong") recordFailedSignIn(email);
    back("signin", next, { error: isLockedOut(email) ? "locked" : code, email });
  }
  clearFailedSignIns(email);
  redirect(next);
}

export async function signUp(form: FormData) {
  const { next, email, password, name, phone } = fields(form);
  // Hidden field real people never fill in, and a limit on sign-ups from one place: stops bots.
  if (String(form.get("website") ?? "")) back("signin", next, { info: "confirm", email });
  if (await tooMany("signup", 5, 60 * 60 * 1000)) back("signup", next, { error: "rate", email, name, phone });
  if (!name) back("signup", next, { error: "name", email, phone });
  if (!phone) back("signup", next, { error: "phone", email, name });
  if (!EMAIL.test(email)) back("signup", next, { error: "email", email, name, phone });
  const weak = passwordProblem(password, email);
  if (weak) back("signup", next, { error: weak, email, name, phone });
  if (password !== String(form.get("confirm") ?? "")) back("signup", next, { error: "mismatch", email, name, phone });
  const { data, error } = await mailer().auth.signUp({
    email,
    password,
    options: { data: { full_name: name, phone }, emailRedirectTo: `${await origin()}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    console.error("Sign up:", error.message);
    back("signup", next, { error: friendly(error.message), email, name, phone });
  }
  // Supabase hides "already registered" when email confirmation is on: it returns a user with no identities.
  if (data.user && data.user.identities?.length === 0) back("signin", next, { error: "exists", email });
  if (data.session) {
    await (await supabaseAuth()).auth.setSession(data.session);
    redirect(next);
  }
  back("signin", next, { info: "confirm", email });
}

export async function forgotPassword(form: FormData) {
  if (await tooMany("forgot", 5, 60 * 60 * 1000)) back("forgot", safeNext(form.get("next")), { error: "rate" });
  const { next, email } = fields(form);
  if (!EMAIL.test(email)) back("forgot", next, { error: "email", email });
  const { error } = await mailer().auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/confirm?next=/reset-password` });
  if (error) {
    console.error("Forgot password:", error.message);
    back("forgot", next, { error: friendly(error.message), email });
  }
  back("signin", next, { info: "reset", email });
}

export async function setNewPassword(form: FormData) {
  const password = String(form.get("password") ?? "");
  const user = await (await supabaseAuth()).auth.getUser();
  const weak = passwordProblem(password, user.data.user?.email ?? "");
  if (weak) redirect(`/reset-password?error=${weak}`);
  if (password !== String(form.get("confirm") ?? "")) redirect("/reset-password?error=mismatch");
  const { error } = await (await supabaseAuth()).auth.updateUser({ password });
  if (error) {
    console.error("New password:", error.message);
    redirect(`/reset-password?error=${/session|jwt|auth/i.test(error.message) ? "expired" : friendly(error.message)}`);
  }
  redirect("/account?password=updated");
}

export async function signOut() {
  if (isLive) await (await supabaseAuth()).auth.signOut();
  else (await cookies()).delete(PREVIEW_COOKIE);
  redirect("/");
}
