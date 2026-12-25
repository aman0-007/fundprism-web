"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FundPicker } from "@/components/search/FundPicker";
import { useFundSearch } from "@/components/search/FundSearch";
import { StarButton } from "@/components/shortlist/StarButton";
import { categoryHref, fundHref } from "@/config/navigation";
import { categoryById } from "@/config/universe";
import { crore, day, given, num, quarter, rupees } from "@/lib/format";
import { rememberFund } from "@/lib/recent";
import type { FundMeta } from "@/types";

interface Props {
  meta: FundMeta;
  /** Another fund of the category, to start a comparison with. */
  rival: string;
  asOf: string;
  /** Last day of the quarter the assets are averaged over. */
  assetsTo: string | null;
}

export function FundHeader({ meta, rival, asOf, assetsTo }: Props) {
  const router = useRouter();
  const search = useFundSearch();
  const tab = usePathname().split("/")[3] || "overview";
  const { name: category, benchmarkName } = categoryById(meta.category);
  useEffect(() => rememberFund(meta.id), [meta.id]);
  const choice = { current: meta.id, onPick: (id: string) => router.push(fundHref(id, tab), { scroll: false }) };
  const facts: [string, ReactNode][] = [
    ["Category", <Link key="category" href={categoryHref(meta.category)} className="tap underline underline-offset-4 hover:text-brand">{category}</Link>],
    ["Compared with", benchmarkName],
    [assetsTo ? `Average assets, ${quarter(assetsTo)}` : "Average assets", given(meta.aum, crore)],
    ["Yearly cost", given(meta.ter, (v) => `${num(v)}%`)],
    ["Prices since", day(meta.since)],
    // Shown only for the funds that have them.
    ...(meta.riskometer ? [["Risk level", meta.riskometer] as [string, string]] : []),
    ...(meta.exitLoad ? [["Exit charge", meta.exitLoad] as [string, string]] : []),
    ...(meta.minSip ? [["Smallest SIP", rupees(meta.minSip)] as [string, string]] : []),
    ...(meta.lockIn ? [["Lock-in", `${meta.lockIn} years`] as [string, string]] : []),
  ];
  return (
    <header>
      <div className="grid gap-5 md:grid-cols-[1fr_20rem] md:items-end">
        <div>
          <h1 className="text-2xl leading-[1.2] sm:text-[2.625rem]">{meta.name}</h1>
          <p className="mt-1 text-muted max-sm:text-sm sm:mt-2">{meta.amcName}. Direct plan, growth option. Figures to {day(asOf)}{meta.pricedTo && meta.pricedTo < asOf ? `, using its latest price, from ${day(meta.pricedTo)}` : ""}.</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[0.9375rem] sm:mt-4 sm:gap-3">
            <Link href={`/lab/?fund=${meta.id}`} className="rounded-card bg-action px-4 py-2 font-semibold text-white hover:bg-action-dark">Calculate<span className="max-sm:hidden"> with this fund</span></Link>
            <Link href={`/compare/?f=${meta.id},${rival}`} className="rounded-card border border-line bg-paper px-4 py-2 font-semibold hover:border-brand hover:text-brand">Compare<span className="max-sm:hidden"> it</span></Link>
            {/* The full field takes its place from tablets up. */}
            <button type="button" aria-haspopup="dialog" onClick={() => search({ title: "Switch fund", ...choice })} className="rounded-card border border-line bg-paper px-4 py-2 font-semibold md:hidden">Switch</button>
            <StarButton id={meta.id} name={meta.name} className="-my-0.5 border border-line bg-paper" />
          </div>
        </div>
        <div className="max-md:hidden"><FundPicker label="Switch fund" name={meta.name} {...choice} /></div>
      </div>
      {/* One line that scrolls sideways on phones. */}
      <dl className="card mt-4 gap-x-6 gap-y-4 px-5 py-3 max-sm:flex max-sm:overflow-x-auto max-sm:whitespace-nowrap sm:mt-6 sm:grid sm:grid-cols-3 sm:py-4 lg:flex lg:flex-wrap lg:justify-between lg:gap-x-8">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
