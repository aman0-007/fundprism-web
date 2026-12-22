"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FundSelect } from "@/components/ui/FundSelect";
import { fundHref } from "@/config/navigation";
import { categoryById } from "@/config/universe";
import { crore, day, rupees } from "@/lib/format";
import type { FundMeta } from "@/types";

interface Props {
  meta: FundMeta;
  funds: Pick<FundMeta, "id" | "name" | "category">[];
  asOf: string;
}

export function FundHeader({ meta, funds, asOf }: Props) {
  const router = useRouter();
  const tab = usePathname().split("/")[3] || "overview";
  // Start the comparison with a neighbour from the same category.
  const peers = funds.filter((f) => f.category === meta.category);
  const rival = peers[(peers.findIndex((f) => f.id === meta.id) + 1) % peers.length].id;
  const facts = [
    ["Category", categoryById(meta.category).name],
    ["Assets", crore(meta.aum)],
    ["Launched", day(meta.launchDate)],
    ["Risk level", meta.riskometer],
    ["Exit charge", meta.exitLoad],
    ["Smallest SIP", rupees(meta.minSip)],
  ];
  return (
    <header>
      <div className="grid gap-5 md:grid-cols-[1fr_20rem] md:items-end">
        <div>
          <h1 className="text-4xl sm:text-5xl">{meta.name}</h1>
          <p className="mt-2 text-muted">{meta.amcName}. Direct plan, growth option. Figures to {day(asOf)}.</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            <Link href={`/lab/?fund=${meta.id}`} className="font-medium text-brand underline underline-offset-4 hover:text-brand-dark">Calculate with this fund</Link>
            <Link href={`/compare/?f=${meta.id},${rival}`} className="font-medium text-brand underline underline-offset-4 hover:text-brand-dark">Compare it</Link>
          </p>
        </div>
        <FundSelect funds={funds} value={meta.id} onChange={(id) => router.push(fundHref(id, tab), { scroll: false })} label="Switch fund" />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-4 sm:grid-cols-3 xl:grid-cols-6">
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
