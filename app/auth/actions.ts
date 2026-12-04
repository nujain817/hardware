"use server";

import { redirect } from "next/navigation";
import { supabaseAuth } from "@/lib/auth";

const safe = (s: string) => (s.startsWith("/") && !s.startsWith("//") ? s : "/");

/** Finishes an email link (confirm sign-up, reset password): the browser hands over the tokens from the link, we store the session cookie. */
export async function finishEmailSignIn(accessToken: string, refreshToken: string, next: string) {
  const { error } = await (await supabaseAuth()).auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) {
    console.error("Email sign-in (session):", error.message);
    redirect(`/login?error=link&next=${encodeURIComponent(safe(next))}`);
  }
  redirect(safe(next));
}
