import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { hardenCookie, SUPABASE_PUBLIC_KEY, SUPABASE_SECRET_KEY, SUPABASE_URL } from "./lib/supabase-env";

/** Keeps the sign-in session fresh on every page view (live mode only). */
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY || !SUPABASE_SECRET_KEY) return res;
  // If Supabase sent a sign-in link back to the home page (redirect URL not on its allow list), finish it.
  const code = req.nextUrl.searchParams.get("code");
  if (code && req.nextUrl.pathname === "/") {
    const to = req.nextUrl.clone();
    to.pathname = "/auth/callback";
    return NextResponse.redirect(to);
  }
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) req.cookies.set(c.name, c.value);
        res = NextResponse.next({ request: req });
        for (const c of list) res.cookies.set(c.name, c.value, hardenCookie(c.options));
      },
    },
  });
  await supabase.auth.getUser();
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|products/|photo/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
