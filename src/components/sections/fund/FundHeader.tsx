"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FundSelect } from "@/components/ui/FundSelect";
import { fundHref } from "@/config/navigation";
import { categoryById } from "@/config/universe";
import { FILES, useFiles } from "@/lib/data/client";
import { crore, day, given, num, rupees } from "@/lib/format";
import type { FundMeta } from "@/types";

interface Props {
  meta: FundMeta;
  /** Another fund of the category, to start a comparison with. */
  rival: string;
  asOf: string;
}

export function FundHeader({ meta, rival, asOf }: Props) {
  const router = useRouter();
  const tab = usePathname().split("/")[3] || "overview";
  const { name: category, benchmarkName } = categoryById(meta.category);
  // The full list is loaded once in the browser instead of being repeated in every page.
  const list = useFiles<Pick<FundMeta, "id" | "name" | "category">[]>([FILES.funds]);
  const facts: [string, string][] = [
    ["Category", category],
    ["Compared with", benchmarkName],
    ["Assets", given(meta.aum, crore)],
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
          <h1 className="text-3xl sm:text-[2.625rem]">{meta.name}</h1>
          <p className="mt-2 text-muted">{meta.amcName}. Direct plan, growth option. Figures to {day(asOf)}.</p>
          <p className="mt-4 flex flex-wrap gap-3 text-[0.9375rem]">
            <Link href={`/lab/?fund=${meta.id}`} className="rounded-card bg-action px-4 py-2 font-semibold text-white hover:bg-action-dark">Calculate with this fund</Link>
            <Link href={`/compare/?f=${meta.id},${rival}`} className="rounded-card border border-line bg-paper px-4 py-2 font-semibold hover:border-brand hover:text-brand">Compare it</Link>
          </p>
        </div>
        <FundSelect funds={list.status === "ready" ? list.data[0] : [meta]} value={meta.id} onChange={(id) => router.push(fundHref(id, tab), { scroll: false })} label="Switch fund" />
      </div>
      <dl className="card mt-6 grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between lg:gap-x-8">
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
