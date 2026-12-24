"use client";

import Link from "next/link";
import { fundHref } from "@/config/navigation";
import { useShortlist } from "@/lib/shortlist";
import type { FundMeta } from "@/types";
import { StarButton } from "./StarButton";

/** The Compare page takes up to four funds. */
const MOST = 4;

/** The starred funds with one way to compare them. Shows nothing until there is one. */
export function Shortlist({ funds }: { funds: Pick<FundMeta, "id" | "name">[] }) {
  const chosen = useShortlist().flatMap((id) => funds.find((f) => f.id === id) ?? []);
  if (!chosen.length) return null;
  const compared = chosen.slice(0, MOST);
  return (
    <section className="card mt-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">Your shortlist</h2>
          <p className="text-sm text-muted">Kept in this browser only.</p>
        </div>
        {compared.length > 1 && <Link href={`/compare/?f=${compared.map((f) => f.id).join(",")}`} className="rounded-card bg-action px-4 py-2 font-semibold text-white hover:bg-action-dark">Compare {chosen.length > MOST ? `the first ${MOST}` : "them"}</Link>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {chosen.map((f) => (
          <li key={f.id} className="flex items-center rounded-card border border-line pl-3">
            <Link href={fundHref(f.id, "overview")} className="py-2 font-medium hover:text-brand hover:underline hover:underline-offset-4">{f.name}</Link>
            <StarButton id={f.id} name={f.name} />
          </li>
        ))}
      </ul>
    </section>
  );
}
