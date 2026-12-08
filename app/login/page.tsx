import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isLive } from "@/lib/data";
import { forgotPassword, signIn, signInPreview, signUp } from "./actions";
import { QUOTE_MODE } from "@/lib/store-config";

export const metadata = { title: "Sign in", robots: { index: false } };

type Mode = "signin" | "signup" | "forgot";
type Props = { searchParams: Promise<{ next?: string; error?: string; info?: string; mode?: string; email?: string; name?: string; phone?: string }> };

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  name: "Please enter your name.",
  phone: "Enter your 10-digit mobile number.",
  wrong: "That email and password don't match. Try again, or reset your password.",
  unconfirmed: "Please confirm your email first. Open the link we sent you when you signed up.",
  exists: "There's already an account with this email. Sign in instead.",
  short: "Choose a password of at least 8 characters.",
  weak: "Use at least 8 characters with at least one letter and one number.",
  common: "That password is too easy to guess. Please choose another one.",
  locked: "Too many wrong passwords for this account. Please wait 15 minutes, or reset your password.",
  mismatch: "The two passwords don't match.",
  rate: "Too many tries just now. Please wait a few minutes and try again.",
  link: "That link didn't work. It may have expired or already been used. Please try again.",
  failed: "Something went wrong. Please try again.",
};
const INFO: Record<string, string> = {
  confirm: "Account created. We've emailed you a link to confirm your email. Click it, and you'll be signed in.",
  reset: "If there's an account with this email, we've sent a link to set a new password. Check spam if it isn't there in a minute.",
};
const TITLES: Record<Mode, [string, string]> = {
  signin: ["Sign in", QUOTE_MODE ? "Sign in to have your details filled in and see your past requests. Your quote list is kept." : "Sign in to place your order and track it later. Your bag is kept."],
  signup: ["Create account", QUOTE_MODE ? "One account for all your quote requests. It takes a minute, and your list is kept." : "One account for your orders and enquiries. Your bag is kept."],
  forgot: ["Reset password", "Enter your email and we'll send you a link to set a new password."],
};

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (await getUser()) redirect(next);
  const mode: Mode = sp.mode === "signup" || sp.mode === "forgot" ? sp.mode : "signin";
  const href = (m: Mode) => `/login?${new URLSearchParams({ mode: m, next, ...(sp.email ? { email: sp.email } : {}) })}`;
  const [title, intro] = isLive ? TITLES[mode] : TITLES.signin;
  const email = <label className="text-sm">Email<input name="email" type="email" required defaultValue={sp.email ?? ""} className="field mt-1" autoComplete="email" /></label>;

  return (
    <div className="mx-auto max-w-[480px] px-4 my-16 md:my-24 py-12 px-6 sm:px-12 text-center bg-sand border border-line">
      <p className="eyebrow text-bronze mb-4">Welcome</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[52px] leading-[1.02] mb-5">{title}</h1>
      <p className="text-muted mb-10">{intro}</p>
      {sp.error && <p className="text-sale text-sm mb-6" role="alert">{ERRORS[sp.error] ?? ERRORS.failed}</p>}
      {sp.info && INFO[sp.info] && <p className="text-sm mb-6 border border-line bg-white p-4 text-left" role="status">{INFO[sp.info]}</p>}

      {!isLive ? (
        <form action={signInPreview} className="flex flex-col gap-3 text-left">
          <input type="hidden" name="next" value={next} />
          <p className="text-xs text-muted text-center">Preview: sign-in is simulated. Enter any name and email.</p>
          <label className="text-sm">Name<input name="name" className="field mt-1" autoComplete="name" /></label>
          <label className="text-sm">Mobile number<input name="phone" inputMode="tel" className="field mt-1" autoComplete="tel" placeholder="10-digit mobile" /></label>
          {email}
          <button className="btn mt-2">Continue</button>
        </form>
      ) : mode === "signin" ? (
        <>
          <form action={signIn} className="flex flex-col gap-3 text-left">
            <input type="hidden" name="next" value={next} />
            {email}
            <label className="text-sm">Password<input name="password" type="password" required className="field mt-1" autoComplete="current-password" /></label>
            <Link href={href("forgot")} className="text-xs text-muted self-end link-line">Forgot password?</Link>
            <button className="btn mt-2">Sign in</button>
          </form>
          <p className="text-sm text-muted mt-8">New here? <Link href={href("signup")} className="link-line text-ink">Create an account</Link></p>
        </>
      ) : mode === "signup" ? (
        <>
          <form action={signUp} className="flex flex-col gap-3 text-left">
            <input type="hidden" name="next" value={next} />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <label className="text-sm">Full name<input name="name" required defaultValue={sp.name ?? ""} className="field mt-1" autoComplete="name" /></label>
            <label className="text-sm">Mobile number<input name="phone" required inputMode="tel" defaultValue={sp.phone ?? ""} className="field mt-1" autoComplete="tel" placeholder="10-digit mobile" /></label>
            {email}
            <label className="text-sm">Password<input name="password" type="password" required minLength={8} className="field mt-1" autoComplete="new-password" /></label>
            <label className="text-sm">Confirm password<input name="confirm" type="password" required minLength={8} className="field mt-1" autoComplete="new-password" /></label>
            <p className="text-xs text-muted">At least 8 characters, with a letter and a number.</p>
            <button className="btn mt-2">Create account</button>
          </form>
          <p className="text-sm text-muted mt-8">Already have an account? <Link href={href("signin")} className="link-line text-ink">Sign in</Link></p>
        </>
      ) : (
        <>
          <form action={forgotPassword} className="flex flex-col gap-3 text-left">
            <input type="hidden" name="next" value={next} />
            {email}
            <button className="btn mt-2">Email me a reset link</button>
          </form>
          <p className="text-sm text-muted mt-8"><Link href={href("signin")} className="link-line text-ink">Back to sign in</Link></p>
        </>
      )}
    </div>
  );
}
