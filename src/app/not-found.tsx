import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <h1 className="text-4xl">There is no page at this address</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">
        The link may be mistyped, or the fund may have closed, merged or changed its name. The Explore page lists every fund.
      </p>
      <Link href="/explore/" className="mt-8 inline-block rounded-card bg-action px-5 py-3 font-semibold text-white hover:bg-action-dark">
        Go to Explore
      </Link>
    </div>
  );
}
