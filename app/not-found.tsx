import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[600px] px-4 py-24 text-center">
      <h1 className="font-display text-5xl mb-4">Page not found</h1>
      <p className="text-muted mb-8">This product may have been removed, or the link is wrong.</p>
      <Link href="/" className="btn">Back to the shop</Link>
    </div>
  );
}
