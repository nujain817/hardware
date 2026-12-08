import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isLive } from "@/lib/data";
import { setNewPassword } from "../login/actions";

export const metadata = { title: "Set a new password", robots: { index: false } };

const ERRORS: Record<string, string> = {
  short: "Choose a password of at least 8 characters.",
  weak: "Use at least 8 characters with at least one letter and one number.",
  common: "That password is too easy to guess. Please choose another one.",
  mismatch: "The two passwords don't match.",
  expired: "Your reset link has expired. Please ask for a new one.",
  failed: "Something went wrong. Please try again.",
};

/** Reached from the reset-password email, after /auth/confirm has signed the person in. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!isLive) redirect("/login");
  if (!(await getUser())) redirect("/login?mode=forgot&error=link");
  return (
    <div className="mx-auto max-w-[480px] px-4 my-16 md:my-24 py-12 px-6 sm:px-12 text-center bg-sand border border-line">
      <p className="eyebrow text-bronze mb-4">Your account</p>
      <h1 className="font-display uppercase tracking-[0.04em] text-[36px] md:text-[50px] leading-[1.02] mb-5">New password</h1>
      <p className="text-muted mb-10">Choose a new password for your account.</p>
      {error && <p className="text-sale text-sm mb-6" role="alert">{ERRORS[error] ?? ERRORS.failed}</p>}
      <form action={setNewPassword} className="flex flex-col gap-3 text-left">
        <label className="text-sm">New password<input name="password" type="password" required minLength={8} className="field mt-1" autoComplete="new-password" /></label>
        <label className="text-sm">Confirm new password<input name="confirm" type="password" required minLength={8} className="field mt-1" autoComplete="new-password" /></label>
        <button className="btn mt-2">Save password</button>
      </form>
    </div>
  );
}
