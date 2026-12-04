import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isLive } from "@/lib/data";
import { signInPreview, signInWithEmail } from "./actions";

export const metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ next?: string; error?: string; sent?: string }> };

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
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
      {error && <p className="text-sale text-sm mb-6">{ERRORS[error] ?? ERRORS.link}</p>}
      {sent && (
        <p className="text-sm mb-6 border border-line bg-white p-4" role="status">
          We&apos;ve sent a sign-in link to <b>{sent}</b>. Click it to continue. Check spam if it isn&apos;t there in a minute.
        </p>
      )}
      {isLive ? (
        <form action={signInWithEmail} className="flex flex-col gap-3 text-left">
          <input type="hidden" name="next" value={next} />
          <label className="text-sm">Email<input name="email" type="email" required defaultValue={sent ?? ""} className="field mt-1" autoComplete="email" /></label>
          <button className="btn mt-2">Email me a sign-in link</button>
          <p className="text-xs text-muted text-center mt-2">No password needed. We&apos;ll email you a link that signs you in.</p>
        </form>
      ) : (
        <form action={signInPreview} className="flex flex-col gap-3 text-left">
          <input type="hidden" name="next" value={next} />
          <p className="text-xs text-muted text-center">Preview: sign-in is simulated. Enter any name and email.</p>
          <label className="text-sm">Name<input name="name" className="field mt-1" autoComplete="name" /></label>
          <label className="text-sm">Email<input name="email" type="email" required className="field mt-1" autoComplete="email" /></label>
          <button className="btn mt-2">Continue</button>
        </form>
      )}
    </div>
  );
}
