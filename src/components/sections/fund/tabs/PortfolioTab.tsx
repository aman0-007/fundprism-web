"use client";

import Link from "next/link";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { DonutChart } from "@/components/charts/DonutChart";
import { ShareBars } from "@/components/charts/ShareBars";
import { fundHref } from "@/config/navigation";
import { COLORS, STEPS } from "@/config/theme";
import type { PortfolioData } from "@/lib/data/tabs/portfolio";
import { betsReview, mixReview, sectorsReview, similarReview, sizeReview, topHoldingsReview } from "@/lib/reviews/holdings";
import { day, pct, points } from "@/lib/format";
import type { TabProps } from "../FundView";
import { Facts, NotShown, TabGrid, two, whole, wide } from "./shared";

type Detail = NonNullable<PortfolioData["detail"]>;
interface Props {
  data: PortfolioData;
  detail: Detail;
}

export function PortfolioTab({ data }: TabProps<PortfolioData>) {
  const { detail } = data;
  if (!detail) {
    return (
      <TabGrid>
        <ChartCard className={wide} title="What the fund holds" method="weights" reading="Largest holdings, company sizes and the difference from the index.">
          <NotShown>{data.incomplete === null ? "Not shown: this fund’s monthly list of holdings is not in our data yet." : `Not shown: the list of holdings we have for this fund adds up to ${pct(data.incomplete, 0)} instead of 100%, so charts made from it would be wrong.`}</NotShown>
        </ChartCard>
      </TabGrid>
    );
  }
  return (
    <TabGrid>
      <Facts
        items={[
          { label: "Holdings", value: String(detail.count), note: `On ${day(detail.asOf)}` },
          { label: "In the ten largest", value: pct(detail.top10) },
          { label: "Active share", value: detail.activeShare === null ? "Not known" : whole(detail.activeShare), note: detail.activeShare === null ? `No list of companies for ${data.benchmarkName} yet` : `Part that differs from ${data.benchmarkName}` },
          { label: "Cash", value: pct(detail.mix.cash), note: detail.mix.cash < 0 ? "Below zero: bills still to be paid" : "Including money about to be invested" },
        ]}
      />
      <TopHoldings data={data} detail={detail} />
      <Allocation detail={detail} />
      <CompanySize data={data} detail={detail} />
      {detail.bets.length > 0 && <Bets data={data} detail={detail} />}
      {detail.sectors && <Sectors data={data} sectors={detail.sectors} />}
      <Similar data={data} detail={detail} />
    </TabGrid>
  );
}

function Allocation({ detail }: { detail: Detail }) {
  const { mix } = detail;
  const slices = [
    { name: "Indian shares", value: mix.shares, color: COLORS.fund },
    { name: "Foreign shares, trusts and funds", value: mix.other, color: COLORS.violet },
    { name: "Bonds", value: mix.debt, color: COLORS.green },
    { name: "Cash", value: mix.cash, color: COLORS.median },
  ].filter((s) => s.value > 0.0005);
  return (
    <ChartCard title="What the money is in" method="weights" review={() => mixReview(detail)} reading={`${pct(mix.shares)} is in Indian shares.`} table={{ head: ["Type", "Share"], rows: slices.map((s) => [s.name, two(s.value)]) }}>
      <DonutChart slices={slices} label={slices.map((s) => `${s.name} ${pct(s.value)}`).join(", ")} />
    </ChartCard>
  );
}

function TopHoldings({ data, detail }: Props) {
  const indexed = detail.activeShare !== null;
  const top = Math.max(...detail.top.flatMap((r) => [r.weight, r.benchmark]));
  return (
    <ChartCard
      className="xl:row-span-2"
      title="Fifteen largest holdings" method="weights"
      reading={indexed ? `The dashed mark is the holding’s weight in ${data.benchmarkName}. A bar past it is a deliberate extra bet.` : `Together they make up ${pct(detail.top.reduce((t, h) => t + h.weight, 0))} of the fund.`}
      table={{ head: ["Holding", "Fund", "Index"], rows: detail.top.map((h) => [h.name, two(h.weight), indexed ? two(h.benchmark) : "Not known"]) }}
      review={() => topHoldingsReview(detail)}
    >
      <ol className="space-y-2.5 py-1 text-sm">
        {detail.top.map((r) => (
          <li key={r.name} className="grid grid-cols-[minmax(0,10.5rem)_1fr_3rem] items-center gap-3">
            <span className="leading-tight"><span className="block font-medium">{r.name}</span>{r.sector && <span className="text-xs text-muted">{r.sector}</span>}</span>
            <span aria-hidden="true" className="relative h-4 rounded-[4px] bg-mist">
              <span className="block h-full rounded-[4px] bg-[var(--c-fund)]" style={{ width: `${(r.weight / top) * 100}%` }} />
              {r.benchmark > 0 && <span className="absolute -inset-y-1 border-l-2 border-dashed border-ink" style={{ left: `min(${(r.benchmark / top) * 100}%, calc(100% - 2px))` }} />}
            </span>
            <span className="text-right font-semibold">{pct(r.weight)}</span>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}

const SIZES = { large: "Large companies", mid: "Mid-sized companies", small: "Small companies" };

function CompanySize({ data, detail }: Props) {
  const { caps, unsized } = detail;
  const row = (name: string, key: "fund" | "benchmark", rest: number) => ({
    name,
    parts: [
      ...caps.map((c, i) => ({ name: SIZES[c.size], value: c[key], color: STEPS[i].fill, text: STEPS[i].text })),
      { name: "Everything else", value: rest, color: STEPS[3].fill, text: STEPS[3].text },
    ],
  });
  const rest = (key: "fund" | "benchmark") => Math.max(0, 1 - caps.reduce((t, c) => t + c[key], 0));
  const indexed = caps.some((c) => c.benchmark > 0);
  const small = caps[2];
  return (
    <ChartCard
      title="Size of the companies held" method="weights"
      reading={`Small companies make up ${pct(small.fund)} of the fund${indexed ? ` and ${pct(small.benchmark)} of ${data.benchmarkName}` : ""}. Smaller companies usually move more.`}
      table={{ head: ["Company size", "Fund", "Index"], rows: caps.map((c) => [SIZES[c.size], pct(c.fund), indexed ? pct(c.benchmark) : ""]) }}
      review={() => sizeReview(detail, data.benchmarkName)}
      note={unsized > 0.01 ? `Everything else includes ${pct(unsized)} in shares whose size is not known.` : "Everything else is bonds, cash, foreign shares and trusts."}
    >
      <ShareBars rows={[row(data.meta.name, "fund", rest("fund")), ...(indexed ? [row(data.benchmarkName, "benchmark", rest("benchmark"))] : [])]} />
    </ChartCard>
  );
}

function Bets({ data, detail: { bets, activeShare } }: Props) {
  const gap = (b: (typeof bets)[number]) => b.weight - b.benchmark;
  const [most, least] = [bets[0], bets[bets.length - 1]];
  return (
    <ChartCard
      className={wide}
      title="Biggest bets against the index" method="active"
      reading={`Largest extra bet: ${most.name} (${points(gap(most))}). Most avoided: ${least.name} (${points(gap(least))}).`}
      legend={[{ name: "More than the index", color: COLORS.fund }, { name: "Less than the index", color: COLORS.below }]}
      table={{ head: ["Holding", "Fund", data.benchmarkName, "Difference"], rows: bets.map((b) => [b.name, two(b.weight), two(b.benchmark), points(gap(b), 2)]) }}
      review={() => betsReview(bets, activeShare, data.benchmarkName)}
      note={`Weight in the fund minus weight in ${data.benchmarkName}.`}
    >
      <BarChart
        horizontal
        showValues
        categories={bets.map((b) => b.name)}
        heading={(i) => `${bets[i].name}<br><span style="font-weight:400">Fund ${two(bets[i].weight)}, index ${two(bets[i].benchmark)}</span>`}
        series={[{ name: "Difference", values: bets.map(gap), color: COLORS.fund, negativeColor: COLORS.below }]}
        format={points}
        axisFormat={(v) => points(v, 0)}
        height={440}
        label="Holdings with the largest difference in weight from the index"
      />
    </ChartCard>
  );
}

function Sectors({ data, sectors }: { data: PortfolioData; sectors: NonNullable<Detail["sectors"]> }) {
  const by = [...sectors].sort((a, b) => b.fund - b.benchmark - (a.fund - a.benchmark));
  const [most, least] = [by[0], by[by.length - 1]];
  return (
    <ChartCard
      className={wide}
      title="Sectors against the index" method="weights"
      reading={`Biggest extra bet: ${most.name.toLowerCase()} (${points(most.fund - most.benchmark)}). Most avoided: ${least.name.toLowerCase()} (${points(least.fund - least.benchmark)}).`}
      legend={[{ name: "Fund", color: COLORS.fund }, { name: data.benchmarkName, color: COLORS.benchmark }]}
      table={{ head: ["Sector", "Fund", "Index", "Difference"], rows: sectors.map((s) => [s.name, pct(s.fund), pct(s.benchmark), points(s.fund - s.benchmark)]) }}
      review={() => sectorsReview(sectors)}
    >
      <BarChart
        horizontal
        showValues
        categories={sectors.map((s) => s.name)}
        series={[{ name: "Fund", values: sectors.map((s) => s.fund), color: COLORS.fund }, { name: data.benchmarkName, values: sectors.map((s) => s.benchmark), color: COLORS.benchmark }]}
        format={pct}
        axisFormat={whole}
        height={60 + sectors.length * 46}
        label="Weights by sector for the fund and its index"
      />
    </ChartCard>
  );
}

function Similar({ data, detail: { similar } }: Props) {
  if (!similar.length) return null;
  const top = similar[0];
  return (
    <ChartCard
      className={wide}
      title="Funds in this category that own the same things" method="overlap"
      reading={`${top.name} is the closest: ${pct(top.shared, 0)} of the two portfolios is the same.${top.shared > 0.5 ? " Owning both adds little variety." : ""}`}
      table={{ head: ["Fund", "Shared"], rows: similar.map((s) => [s.name, pct(s.shared)]) }}
      review={() => similarReview(similar)}
      note="Adds up the smaller weight of every shared holding."
    >
      <ol className="space-y-2.5 py-1 text-sm">
        {similar.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,14rem)_1fr_3rem] items-center gap-3">
            <Link href={fundHref(s.id, "portfolio")} className="tap font-medium underline underline-offset-4 hover:text-brand">{s.name}</Link>
            <span aria-hidden="true" className="h-4 rounded-[4px] bg-mist"><span className="block h-full rounded-[4px] bg-[var(--c-fund)]" style={{ width: `${s.shared * 100}%` }} /></span>
            <span className="text-right font-semibold"><Link href={`/compare/?f=${data.meta.id},${s.id}`} title="Compare the two" className="tap underline underline-offset-4 hover:text-brand">{pct(s.shared, 0)}</Link></span>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}
