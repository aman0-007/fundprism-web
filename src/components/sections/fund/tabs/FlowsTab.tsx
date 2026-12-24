"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { Segmented } from "@/components/ui/Segmented";
import { fundHref } from "@/config/navigation";
import { COLORS } from "@/config/theme";
import type { FlowsData } from "@/lib/data/tabs/flows";
import { assetsReview, changeReview, flowReview } from "@/lib/reviews/holdings";
import { costRankReview } from "@/lib/reviews/peers";
import { compactCrore, crore, given, num, pct, quarter, signedCrore } from "@/lib/format";
import { CostCard } from "../cards";
import type { TabProps } from "../FundView";
import { NotShown, TabGrid, wide } from "./shared";

type Props = { data: FlowsData };

export function FlowsTab({ data, category }: TabProps<FlowsData>) {
  return (
    <TabGrid>
      {data.quarters.length < 2 ? (
        <ChartCard className={wide} title="Assets managed" method="flows" reading="How large the fund is, and where the money came from.">
          <NotShown>Not shown: fewer than two quarters of asset figures have been published for this fund.</NotShown>
        </ChartCard>
      ) : (
        <>
          <Assets data={data} />
          <NetFlow data={data} />
          <Change data={data} />
        </>
      )}
      <CostCard meta={data.meta} ter={data.ter} category={category} />
      <CostRank data={data} />
    </TabGrid>
  );
}

function Assets({ data: { meta, quarters } }: Props) {
  const lines = useMemo(() => [{ name: "Average assets", series: { dates: quarters.map((q) => q.end), values: quarters.map((q) => q.aum) }, color: COLORS.fund, area: true, width: 2.5 }], [quarters]);
  const now = quarters.at(-1)!;
  const before = quarters.at(-5);
  const change = before && now.aum / before.aum - 1;
  return (
    <ChartCard
      className={wide}
      title="Assets managed" method="flows"
      reading={`${crore(now.aum)} on average in ${quarter(now.end)}, against ${crore(quarters[0].aum)} in ${quarter(quarters[0].end)}.${change === undefined ? "" : ` Over the last year assets ${change >= 0 ? "grew" : "shrank"} ${pct(Math.abs(change), 0)}.`}`}
      table={{ head: ["Quarter", "Average assets"], rows: quarters.map((q) => [quarter(q.end), crore(q.aum)]).reverse() }}
      review={() => assetsReview(quarters)}
      note="₹ crore, average over each quarter, all plans of the fund together."
    >
      <LineChart lines={lines} format={crore} axisFormat={compactCrore} min={0} height={300} label={`Average assets of ${meta.name} by quarter`} />
    </ChartCard>
  );
}

const SPANS = [{ id: "4", name: "1Y" }, { id: "12", name: "3Y" }, { id: "20", name: "5Y" }, { id: "99", name: "All" }];

function NetFlow({ data }: Props) {
  const [span, setSpan] = useState("20");
  const shown = data.quarters.slice(-Number(span));
  const known = shown.flatMap((q) => (q.flow === null ? [] : [q.flow]));
  const total = known.reduce((a, b) => a + b, 0);
  const out = known.filter((f) => f < 0).length;
  return (
    <ChartCard
      className={wide}
      title="Money coming in and going out" method="flows"
      reading={known.length ? `Investors ${total >= 0 ? "added" : "took out"} about ${crore(Math.abs(total))} over ${known.length} quarters, with more leaving than arriving in ${out} of them.` : "No estimate is available for these quarters."}
      controls={<Segmented label="Period" options={SPANS} value={span} onChange={setSpan} />}
      legend={[{ name: "More came in", color: COLORS.fund }, { name: "More went out", color: COLORS.below }]}
      table={{ head: ["Quarter", "Net flow, estimate"], rows: shown.map((q) => [quarter(q.end), given(q.flow, signedCrore, "Not known")]).reverse() }}
      review={() => flowReview(shown)}
      note="₹ crore. An estimate: the change in average assets that the fund’s own return does not explain."
    >
      <BarChart categories={shown.map((q) => quarter(q.end))} series={[{ name: "Net flow", values: shown.map((q) => q.flow), color: COLORS.fund, negativeColor: COLORS.below }]} format={signedCrore} axisFormat={compactCrore} height={300} label="Estimated net flow of money into the fund by quarter" />
    </ChartCard>
  );
}

function Change({ data: { years } }: Props) {
  const known = years.filter((y) => y.flow !== null);
  const flow = known.reduce((a, y) => a + y.flow!, 0);
  const market = known.reduce((a, y) => a + y.market!, 0);
  if (!known.length) return null;
  return (
    <ChartCard
      className={wide}
      title="Why assets changed each year" method="flows"
      reading={
        flow > 0 && market > 0
          ? `Across these years, about ${num((flow / (flow + market)) * 100, 0)}% of the growth came from investors adding money and the rest from the market.`
          : `Across these years, investors changed assets by about ${signedCrore(flow)} and the market by ${signedCrore(market)}.`
      }
      legend={[{ name: "Investors", color: COLORS.fund }, { name: "Market", color: COLORS.green }]}
      table={{ head: ["Year", "Start", "Investors", "Market", "End"], rows: years.map((y) => [y.label, crore(y.opening), given(y.flow, signedCrore, "Not known"), given(y.market, signedCrore, "Not known"), crore(y.closing)]).reverse() }}
      review={() => changeReview(years)}
      note={`Market = closing assets − opening assets − net flow.${known.length < years.length ? " Years with a missing quarter are left blank." : ""}`}
    >
      <BarChart
        categories={years.map((y) => y.label.replace(" so far", ""))}
        heading={(i) => years[i].label}
        series={[{ name: "Investors", values: years.map((y) => y.flow), color: COLORS.fund }, { name: "Market", values: years.map((y) => y.market), color: COLORS.green }]}
        format={signedCrore}
        axisFormat={compactCrore}
        height={300}
        label="Yearly change in assets split between investor flows and market movement"
      />
    </ChartCard>
  );
}

function CostRank({ data: { meta, costs } }: Props) {
  if (meta.ter === null) return null;
  const top = Math.max(...costs.map((c) => c.ter));
  const cheaper = costs.filter((c) => c.ter < meta.ter!).length;
  return (
    <ChartCard
      title="Cost against every peer" method="cost"
      reading={cheaper ? `${cheaper} of ${costs.length - 1} peers ${cheaper === 1 ? "charges" : "charge"} less.` : "No peer charges less."}
      review={() => costRankReview(costs, meta.ter!)}
      note="Yearly expense ratio, direct plans, cheapest first."
    >
      <ol className="max-h-[26rem] space-y-1 overflow-y-auto pr-1 text-sm" tabIndex={0} aria-label="Expense ratio of every fund in the category">
        {costs.map((c) => {
          const me = c.id === meta.id;
          return (
            <li key={c.id} className={`grid grid-cols-[minmax(0,12rem)_1fr_3rem] items-center gap-3 rounded-[4px] ${me ? "bg-mist py-1" : ""}`}>
              {me ? <span className="truncate font-bold">{c.name}</span> : <Link href={fundHref(c.id, "flows")} title={c.name} className="truncate underline underline-offset-4 hover:text-brand">{c.name}</Link>}
              <span aria-hidden="true" className="h-3.5"><span className="block h-full rounded-[4px]" style={{ width: `${(c.ter / top) * 100}%`, background: me ? COLORS.fund : COLORS.quiet }} /></span>
              <span className={`text-right ${me ? "font-bold" : ""}`}>{num(c.ter)}%</span>
            </li>
          );
        })}
      </ol>
    </ChartCard>
  );
}
