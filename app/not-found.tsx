import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[600px] px-4 py-24 text-center">
      <h1 className="font-display uppercase tracking-[0.04em] text-[38px] md:text-[56px] leading-[1.02] mb-5">Page not found</h1>
      <p className="text-muted mb-8">This product may have been removed, or the link is wrong.</p>
      <Link href="/" className="btn">Back to the shop</Link>
    </div>
  );
}
