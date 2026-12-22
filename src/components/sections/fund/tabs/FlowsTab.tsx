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
import { compactCrore, crore, monthYear, num, signedCrore } from "@/lib/format";
import { CostCard } from "../cards";
import { TabGrid, wide } from "./shared";

export function FlowsTab({ data }: { data: FlowsData }) {
  return (
    <TabGrid>
      <Assets data={data} />
      <NetFlow data={data} />
      <Change data={data} />
      <CostCard meta={data.meta} ter={{ dates: data.dates, values: data.ter }} median={{ dates: data.dates, values: data.terMedian }} />
      <CostRank data={data} />
    </TabGrid>
  );
}

function Assets({ data }: { data: FlowsData }) {
  const lines = useMemo(() => [{ name: "Assets", series: { dates: data.dates, values: data.aum }, color: COLORS.fund, area: true, width: 2.5 }], [data]);
  const now = data.aum.at(-1)!;
  const times = now / data.aum[0];
  const years = data.aum.length / 12;
  const lastYear = data.aum.length > 12 ? now / data.aum.at(-13)! - 1 : null;
  return (
    <ChartCard
      className={wide}
      title="Assets managed"
      reading={`${crore(now)} now, ${num(times, 1)} times the figure ${num(years, 0)} years ago.${lastYear === null ? "" : ` Over the last year assets ${lastYear >= 0 ? "grew" : "shrank"} ${num(Math.abs(lastYear) * 100, 0)}%.`}`}
      table={{ head: ["Month", "Assets"], rows: data.dates.map((d, i) => [monthYear(d), crore(data.aum[i])]).reverse() }}
      note="₹ crore, month-end."
    >
      <LineChart lines={lines} format={crore} axisFormat={compactCrore} min={0} height={300} label={`Assets managed by ${data.meta.name} by month`} />
    </ChartCard>
  );
}

const SPANS = [{ id: "12", name: "1Y" }, { id: "36", name: "3Y" }, { id: "120", name: "All" }];

function NetFlow({ data }: { data: FlowsData }) {
  const [span, setSpan] = useState("36");
  const n = Math.min(Number(span), data.dates.length);
  const flows = data.netFlow.slice(-n);
  const dates = data.dates.slice(-n);
  const total = flows.reduce((a, b) => a + b, 0);
  const out = flows.filter((f) => f < 0).length;
  return (
    <ChartCard
      className={wide}
      title="Money coming in and going out" method="flows"
      reading={`Investors ${total >= 0 ? "added" : "took out"} ${crore(Math.abs(total))} over ${n} months, with more leaving than arriving in ${out} of them.`}
      controls={<Segmented label="Period" options={SPANS} value={span} onChange={setSpan} />}
      legend={[{ name: "More came in", color: COLORS.fund }, { name: "More went out", color: COLORS.median }]}
      table={{ head: ["Month", "Net flow"], rows: dates.map((d, i) => [monthYear(d), signedCrore(flows[i])]).reverse() }}
      note="₹ crore. Purchases minus withdrawals."
    >
      <BarChart categories={dates.map(monthYear)} series={[{ name: "Net flow", values: flows, color: COLORS.fund, negativeColor: COLORS.median }]} format={signedCrore} axisFormat={compactCrore} height={300} label="Net flow of money into the fund by month" />
    </ChartCard>
  );
}

function Change({ data }: { data: FlowsData }) {
  const { years } = data;
  const flow = years.reduce((a, y) => a + y.flow, 0);
  const market = years.reduce((a, y) => a + y.market, 0);
  const share = flow / (flow + market);
  return (
    <ChartCard
      className={wide}
      title="Why assets changed each year" method="flows"
      reading={
        flow > 0 && market > 0
          ? `Across these years, ${num(share * 100, 0)}% of the growth came from investors adding money and the rest from the market.`
          : `Across these years, investors changed assets by ${signedCrore(flow)} and the market by ${signedCrore(market)}.`
      }
      legend={[{ name: "Investors", color: COLORS.fund }, { name: "Market", color: COLORS.green }]}
      table={{ head: ["Year", "Start", "Investors", "Market", "End"], rows: years.map((y) => [y.label, crore(y.opening), signedCrore(y.flow), signedCrore(y.market), crore(y.closing)]).reverse() }}
      note="Market = closing assets − opening assets − net flow."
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

function CostRank({ data }: { data: FlowsData }) {
  const top = Math.max(...data.costs.map((c) => c.ter));
  const cheaper = data.costs.filter((c) => c.ter < data.meta.ter).length;
  return (
    <ChartCard
      title="Cost against every peer" method="cost"
      reading={cheaper ? `${cheaper} of ${data.costs.length - 1} peers ${cheaper === 1 ? "charges" : "charge"} less.` : "No peer charges less."}
      note="Yearly expense ratio, direct plans, cheapest first."
    >
      <ol className="space-y-1 text-sm">
        {data.costs.map((c) => {
          const me = c.id === data.meta.id;
          return (
            <li key={c.id} className="grid grid-cols-[minmax(0,12rem)_1fr_3rem] items-center gap-3">
              {me ? <span className="truncate font-bold">{c.name}</span> : <Link href={fundHref(c.id, "flows")} className="truncate underline underline-offset-4 hover:text-brand">{c.name}</Link>}
              <span aria-hidden="true" className="h-3.5"><span className="block h-full rounded-r-[3px]" style={{ width: `${(c.ter / top) * 100}%`, background: me ? COLORS.fund : "#c3cddb" }} /></span>
              <span className={`text-right ${me ? "font-bold" : ""}`}>{num(c.ter)}%</span>
            </li>
          );
        })}
      </ol>
    </ChartCard>
  );
}
