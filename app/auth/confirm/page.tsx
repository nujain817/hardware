"use client";

import { useEffect, useRef } from "react";
import { finishEmailSignIn } from "../actions";

/** Email sign-in links land here with the session in the URL fragment, which only the browser can read. */
export default function ConfirmPage() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const next = new URLSearchParams(window.location.search).get("next") ?? "/";
    const access = hash.get("access_token");
    const refresh = hash.get("refresh_token");
    if (access && refresh) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      void finishEmailSignIn(access, refresh, next);
    } else {
      if (hash.get("error_description")) console.error("Email sign-in:", hash.get("error_description"));
      window.location.replace(`/login?error=link&next=${encodeURIComponent(next)}`);
    }
  }, []);
  return (
    <div className="mx-auto max-w-[480px] px-6 my-24 text-center">
      <p className="eyebrow text-bronze mb-4">One moment</p>
      <p className="font-display text-4xl">Signing you in…</p>
    </div>
  );
}
