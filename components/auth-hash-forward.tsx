"use client";

import { useEffect } from "react";

/** If Supabase sends a sign-in link to another page (e.g. the home page), pass it on to /auth/confirm. */
export function AuthHashForward() {
  useEffect(() => {
    const h = window.location.hash;
    if (window.location.pathname !== "/auth/confirm" && /access_token=|error_description=/.test(h))
      window.location.replace(`/auth/confirm${window.location.search}${h}`);
  }, []);
  return null;
}
