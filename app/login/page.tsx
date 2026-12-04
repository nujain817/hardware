import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isLive } from "@/lib/data";
import { signInWithEmail, signInWithGoogle } from "./actions";

export const metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ next?: string; error?: string; sent?: string }> };

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  google: "Google sign-in didn't work. Please use your email below instead.",
  link: "That sign-in link didn't work. It may have expired or already been used. Please ask for a new one below.",
  send: "We couldn't send the email. Please try again in a minute.",
  rate: "Too many sign-in emails just now. Please wait a few minutes and try again.",
};

export default async function LoginPage({ searchParams }: Props) {
  const { next = "/", error, sent } = await searchParams;
  if (await getUser()) redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
  return (
    <div className="mx-auto max-w-[480px] px-4 my-16 md:my-24 py-12 px-6 sm:px-12 text-center bg-sand border border-line">
      <p className="eyebrow text-bronze mb-4">Welcome</p>
      <h1 className="font-display text-[48px] md:text-[60px] leading-none mb-5">Sign in</h1>
      <p className="text-muted mb-10">Sign in to place your order and track it later. Your bag is kept.</p>
      {error && <p className="text-sale text-sm mb-6">{ERRORS[error] ?? ERRORS.google}</p>}
      {sent && (
        <p className="text-sm mb-6 border border-line bg-white p-4" role="status">
          We&apos;ve sent a sign-in link to <b>{sent}</b>. Open it on this device to continue. Check spam if it isn&apos;t there in a minute.
        </p>
      )}
      <form action={signInWithGoogle} className="flex flex-col gap-3 text-left">
        <input type="hidden" name="next" value={next} />
        {!isLive && (
          <>
            <p className="text-xs text-muted text-center">Preview: Google sign-in is simulated. Enter any name and email.</p>
            <label className="text-sm">Name<input name="name" className="field mt-1" autoComplete="name" /></label>
            <label className="text-sm">Email<input name="email" type="email" required className="field mt-1" autoComplete="email" /></label>
          </>
        )}
        <button className="btn btn-outline gap-3 mt-2">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </button>
      </form>
      {isLive && (
        <>
          <p className="flex items-center gap-4 my-6 text-xs text-muted eyebrow"><span className="flex-1 h-px bg-line" />or<span className="flex-1 h-px bg-line" /></p>
          <form action={signInWithEmail} className="flex flex-col gap-3 text-left">
            <input type="hidden" name="next" value={next} />
            <label className="text-sm">Email<input name="email" type="email" required defaultValue={sent ?? ""} className="field mt-1" autoComplete="email" /></label>
            <button className="btn">Email me a sign-in link</button>
          </form>
        </>
      )}
    </div>
  );
}
