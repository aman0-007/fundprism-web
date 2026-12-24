"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StarButton } from "@/components/shortlist/StarButton";
import { categoryById } from "@/config/universe";
import { crore, given, num } from "@/lib/format";
import { matchFunds } from "@/lib/search";
import type { FundMeta } from "@/types";

/** Rows shown before the reader asks for all of them. */
const FIRST = 15;

type SortKey = "name" | "aum" | "ter";

/** Links in long lists here and in the rankings are not fetched ahead, which would load every fund's page. */
export function FundList({ funds }: { funds: FundMeta[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("aum");
  const [all, setAll] = useState(false);

  const shown = useMemo(() => {
    return [...matchFunds(funds, query)].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "aum" ? (b.aum ?? 0) - (a.aum ?? 0) : (a.ter ?? 99) - (b.ter ?? 99)));
  }, [funds, query, sort]);

  return (
    <section className="pt-16">
      <h2 className="text-2xl">Find a fund</h2>
      <div className="mt-5 flex flex-wrap items-end gap-4">
        <label className="min-w-0 flex-1 basis-64 text-sm font-medium sm:max-w-md">
          Fund, category or fund house
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mt-1 block min-h-11 w-full rounded-card border border-field bg-paper px-3 text-base font-normal"
          />
        </label>
        <label className="text-sm font-medium">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="mt-1 block min-h-11 rounded-card border border-field bg-paper px-3 text-base font-normal"
          >
            <option value="name">Name</option>
            <option value="aum">Largest first</option>
            <option value="ter">Lowest cost first</option>
          </select>
        </label>
        <p className="pb-3 text-sm text-muted" aria-live="polite">{shown.length} of {funds.length} funds. Sizes are averages for the latest quarter.</p>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 border-y border-line py-8">
          No fund matches “{query}”.{" "}
          <button type="button" onClick={() => setQuery("")} className="font-medium text-brand underline underline-offset-4">Clear the search</button>
        </p>
      ) : (
        <ul className="card mt-6 px-5">
          {(all ? shown : shown.slice(0, FIRST)).map((f) => (
            <li key={f.id} className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-line py-3.5 text-sm last:border-0 md:grid-cols-[1.7fr_1fr_1fr_0.8fr_1.6fr] md:items-center">
              <span className="col-span-2 flex items-center justify-between gap-1 md:col-span-1 md:flex-row-reverse md:justify-end">
                <Link href={`/funds/${f.id}/`} prefetch={false} className="text-base font-semibold hover:text-brand hover:underline hover:underline-offset-4">{f.name}</Link>
                <StarButton id={f.id} name={f.name} className="-my-2.5 max-md:-mr-3 md:-ml-3" />
              </span>
              <span>{categoryById(f.category).name}</span>
              <span className="text-right">{given(f.aum, crore)}</span>
              <span className="md:text-right">{given(f.ter, (v) => `${num(v)}% a year`)}</span>
              <span className="text-right text-muted md:pl-6 md:text-left">{f.amcName}</span>
            </li>
          ))}
        </ul>
      )}
      {!all && shown.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="mt-4 min-h-11 rounded-card border border-field bg-paper px-5 font-semibold hover:border-brand hover:text-brand">Show all {shown.length} funds</button>
      )}
    </section>
  );
}
