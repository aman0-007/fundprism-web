"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { QuarterKey, QuarterTag } from "@/components/ui/Quarter";
import { Segmented } from "@/components/ui/Segmented";
import { fundHref } from "@/config/navigation";
import { COLORS, QUARTILE } from "@/config/theme";
import type { PeersData } from "@/lib/data/tabs/peers";
import { returnEvidence, yearEvidence } from "@/lib/evidence";
import { riskReturnReview } from "@/lib/reviews/overview";
import { gapReview, movementReview, rankReview, yearTableReview } from "@/lib/reviews/peers";
import { crore, given, monthYear, num, pct, points } from "@/lib/format";
import { nameInCategory } from "@/lib/names";
import type { TabProps } from "../FundView";
import { NotShown, TabGrid, wide } from "./shared";

type Props = TabProps<PeersData>;

export function PeersTab({ data, category }: Props) {
  return (
    <TabGrid>
      <RankOverTime data={data} />
      <YearTable data={data} category={category} />
      <GapToMedian data={data} category={category} />
      <Movement data={data} category={category} />
      <Scatter data={data} category={category} />
    </TabGrid>
  );
}

const BANDS = ([1, 2, 3, 4] as const).map((q) => ({ from: (q - 1) / 4, to: q / 4, name: QUARTILE[q].name, color: QUARTILE[q].fill }));
const place = (v: number) => (v === 1 ? "Last in category" : `In the top ${pct(v, 0)}`);
type Window = "12" | "36" | "60";

function RankOverTime({ data }: { data: PeersData }) {
  const [window, setWindow] = useState<Window>(data.history["36"] ? "36" : "12");
  const h = data.history[window];
  const lines = useMemo(() => (h ? [{ name: data.meta.name, series: { dates: h.dates, values: h.position }, color: COLORS.ink, width: 2.5 }] : []), [h, data]);
  if (!h) {
    return (
      <ChartCard className={wide} title="Place in the category over time" method="quartile" reading="Where the fund ranked at each month-end.">
        <NotShown>Not shown: the fund is too new to have been ranked more than once.</NotShown>
      </ChartCard>
    );
  }
  const total = h.dates.length;
  const top = h.quartiles[1] / total;
  const name = { "12": "1Y", "36": "3Y", "60": "5Y" }[window];
  return (
    <ChartCard
      className={wide}
      title="Place in the category over time" method="quartile"
      reading={`Ranked at each month-end on ${name} return. In the top quarter ${pct(top, 0)} of the time, and in the top half ${pct(top + h.quartiles[2] / total, 0)}.`}
      controls={
        <Segmented
          label="Ranked on"
          options={[{ id: "12", name: "1Y return" }, { id: "36", name: "3Y return", disabled: !data.history["36"] }, { id: "60", name: "5Y return", disabled: !data.history["60"] }]}
          value={window}
          onChange={setWindow}
        />
      }
      table={{ head: ["Month", "Rank", "Funds ranked"], rows: h.dates.map((d, i) => [monthYear(d), h.rank[i], h.count[i]]).reverse() }}
      review={() => rankReview(h)}
      note="Higher on the chart is better. The number of peers changes as funds launch."
    >
      <LineChart lines={lines} format={place} axisFormat={(v) => (v === 0 ? "Best" : v === 1 ? "Worst" : "")} min={0} max={1} inverse bands={BANDS} height={360} label={`Rank of ${data.meta.name} within its category at each month-end`} />
    </ChartCard>
  );
}

function YearTable({ data, category }: Props) {
  const show = useEvidence();
  const { labels, rows, info } = data.years;
  const explain = (id: string, i: number) =>
    show(yearEvidence({ benchmarkName: category.benchmarkName, label: labels[i], info: info[i], peers: rows.flatMap((r) => (r.cells[i] ? [{ id: r.id, name: r.name, cell: r.cells[i]! }] : [])) }, id));
  const own = rows.find((r) => r.id === data.meta.id)!;
  return (
    <ChartCard
      className={wide}
      title="Quartile in each calendar year" method="quartile"
      reading={own.counted ? `${data.meta.name} finished in the top half in ${own.topHalf} of ${own.counted} full year${own.counted === 1 ? "" : "s"}. The most consistent funds are listed first.` : `${data.meta.name} has not completed a calendar year yet. The most consistent funds are listed first.`}
      table={{ head: ["Fund", ...labels], rows: rows.map((r) => [r.name, ...r.cells.map((c) => (c ? `${QUARTILE[c.quartile].name}, ${pct(c.value)}` : "Not running"))]) }}
      review={() => yearTableReview(data)}
      note="Each number is the rank that year; 1 is best. Select one to see where it came from. Blank years are before the fund’s first full year."
    >
      <QuarterKey className="mb-3" />
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Quartile by year, scrolls sideways">
        <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-[3px] text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 bg-paper text-left font-semibold sm:w-52">Fund</th>
              {labels.map((l) => <th key={l} scope="col" className="align-bottom font-semibold">{l}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const me = r.id === data.meta.id;
              return (
                <tr key={r.id}>
                  <th scope="row" className={`sticky left-0 z-10 bg-paper pr-2 text-left ${me ? "font-bold" : "font-medium"}`}>
                    {me ? <span className="block border-l-4 border-ink pl-2">{nameInCategory(r.name)}</span> : <Link href={fundHref(r.id, "peers")} prefetch={false} className="flex min-h-10 items-center underline underline-offset-4 hover:text-brand">{nameInCategory(r.name)}</Link>}
                  </th>
                  {r.cells.map((c, i) => c ? (
                    <td key={labels[i]} title={`${r.name}, ${labels[i]}: ${pct(c.value)}, ranked ${c.rank}`} className="p-0">
                      <button type="button" aria-haspopup="dialog" aria-label={`${r.name}, ${labels[i]}: ranked ${c.rank}, ${QUARTILE[c.quartile].name.toLowerCase()}, ${pct(c.value)}`} onClick={() => explain(r.id, i)} className="h-10 w-full rounded-[3px] text-center font-semibold hover:outline-2 hover:outline-ink" style={{ background: QUARTILE[c.quartile].fill, color: QUARTILE[c.quartile].text }}>
                        {c.rank}
                      </button>
                    </td>
                  ) : <td key={labels[i]} className="bg-mist"><span className="sr-only">Not running</span></td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}

function GapToMedian({ data, category }: Props) {
  const show = useEvidence();
  return (
    <ChartCard
      title="Distance from the category median" method="gap"
      reading="A rank can change on a tiny difference. This shows how big the gap really is, in percentage points."
      table={{ head: ["Period", "Gap", "Rank"], rows: data.periods.map((p) => [p.id, p.now ? points(p.now.gapToMedian, 2) : "Too new", p.now ? `${p.now.rank} of ${p.now.count}` : ""]) }}
      review={() => gapReview(data.periods)}
      note="A year, for periods over one year. Select a bar to see where it came from."
    >
      <BarChart
        categories={data.periods.map((p) => p.id)}
        series={[{ name: "Fund minus median", color: COLORS.fund, negativeColor: COLORS.below, values: data.periods.map((p) => p.now?.gapToMedian ?? null) }]}
        format={points}
        onSelect={(i) => show(returnEvidence(category, data.meta.id, data.periods[i].id))}
        height={320}
        label="Gap between the fund and the category median over nine periods"
      />
    </ChartCard>
  );
}

function Movement({ data, category }: Props) {
  const moved = data.periods.filter((p) => p.now && p.before && p.now.quartile !== p.before.quartile).length;
  return (
    <ChartCard
      title={`What moved since ${monthYear(data.previousMonth)}`} method="movement"
      reading={moved ? `The fund moved to another quarter in ${moved} of ${data.periods.length} periods over the last month.` : "The fund stayed in the same quarter in every period."}
      review={() => movementReview(data.periods)}
      note="Rank 1 is best."
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left">
            <th scope="col" className="py-2 font-semibold">Period</th>
            <th scope="col" className="py-2 font-semibold">Before</th>
            <th scope="col" className="py-2 font-semibold">Now</th>
            <th scope="col" className="py-2 text-right font-semibold">Change</th>
          </tr>
        </thead>
        <tbody>
          {data.periods.map((p) => {
            const change = p.now && p.before ? p.before.rank - p.now.rank : null;
            return (
              <tr key={p.id} className="border-b border-line">
                <th scope="row" className="py-1.5 text-left font-semibold">{p.id}</th>
                <td className="py-1.5">{p.before ? <QuarterTag quarter={p.before.quartile}>{p.before.rank} of {p.before.count}</QuarterTag> : <span className="text-muted">Not ranked</span>}</td>
                <td className="py-1.5">{p.now ? <EvidenceButton label={`${p.id}: ranked ${p.now.rank} of ${p.now.count}`} evidence={() => returnEvidence(category, data.meta.id, p.id)}><QuarterTag quarter={p.now.quartile}>{p.now.rank} of {p.now.count}</QuarterTag></EvidenceButton> : <span className="text-muted">Too new</span>}</td>
                <td className="py-1.5 text-right">{change === null ? "" : change === 0 ? <span className="text-muted">Same</span> : change > 0 ? `▲ up ${change}` : `▼ down ${-change}`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ChartCard>
  );
}

function Scatter({ data, category }: Props) {
  const own = category.risk.find((p) => p.id === data.meta.id);
  const better = own ? category.risk.filter((p) => p.ret > own.ret && p.vol < own.vol).length : 0;
  return (
    <ChartCard
      className={wide}
      title="Return against risk, last three years" method="volatility"
      reading={!own ? "This fund is under three years old, so only its peers are shown." : better ? `${better} peer${better === 1 ? "" : "s"} earned more with less risk. Those sit above and to the left of this fund.` : "No peer earned more with less risk."}
      table={{ head: ["Fund", "3Y return a year", "Volatility", "Sharpe ratio", "Average assets"], rows: [...category.risk].sort((a, b) => b.ret - a.ret).map((p) => [p.name, pct(p.ret), pct(p.vol), num(p.sharpe), given(p.aum, crore)]) }}
      review={() => riskReturnReview(category, data.meta.id)}
      note="Larger dots are larger funds. Select one to open it."
    >
      <RiskReturnChart points={category.risk} highlightId={data.meta.id} labelAll />
    </ChartCard>
  );
}
