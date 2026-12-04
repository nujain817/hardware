import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseAuth } from "@/lib/auth";

/** Google (and code-style email links) send people back here; Supabase turns the code into a session cookie. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const nextParam = url.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  const auth = await supabaseAuth();
  let failure = url.searchParams.get("error_description") ?? "no code in the link";
  if (tokenHash) {
    const { error } = await auth.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    failure = error.message;
  } else if (code) {
    const { error } = await auth.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    failure = error.message;
  }
  console.error("Sign-in callback failed:", failure);
  const kind = tokenHash || /verifier|otp|expired|email/i.test(failure) ? "link" : "google";
  return NextResponse.redirect(new URL(`/login?error=${kind}&next=${encodeURIComponent(next)}`, url.origin));
}
