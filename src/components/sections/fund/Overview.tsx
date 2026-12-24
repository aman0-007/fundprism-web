"use client";

import { useMemo, useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { EvidenceButton } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import { RISK_FREE_RATE } from "@/lib/calculations/risk";
import type { OverviewData, RollingSet } from "@/lib/data/overview";
import { rankedEvidence, returnEvidence, type Evidence } from "@/lib/evidence";
import { riskReturnReview, rollingReview } from "@/lib/reviews/overview";
import { crore, day, given, num, pct, rupees } from "@/lib/format";
import { CaptureCard, CostCard, DrawdownCard, RiskometerCard } from "./cards";
import type { TabProps } from "./FundView";
import { StandsOut } from "./StandsOut";
import { NotShown, lateIndex, valueOn } from "./tabs/shared";

type Props = TabProps<OverviewData>;

export function Overview({ data, category }: Props) {
  const { cells } = category.rows.find((r) => r.fund.id === data.meta.id)!;
  return (
    <div className="arrive-cards grid min-w-0 gap-5 xl:grid-cols-2">
      <StandsOut data={data} category={category} />
      <Summary data={data} category={category} />
      <Rolling data={data} />
      <RiskometerCard meta={data.meta} category={category} />
      <DrawdownCard meta={data.meta} benchmarkName={data.benchmarkName} drawdown={data.drawdown} benchmark={data.benchmarkDrawdown.series} />
      <RiskReturn data={data} category={category} />
      <CaptureCard name={data.meta.name} capture={data.capture} peers={{ view: category, id: data.meta.id }} tooNew={!cells["3Y"] || category.periods["3Y"].benchmark === null} />
      <CostCard meta={data.meta} ter={data.ter} category={category} />
    </div>
  );
}

function Summary({ data, category }: Props) {
  const { meta } = data;
  const { cells } = category.rows.find((r) => r.fund.id === meta.id)!;
  // The longest of these periods that the fund has completed.
  const period = (["3Y", "1Y", "6M", "3M"] as const).find((p) => cells[p])!;
  const main = cells[period]!;
  const point = category.risk.find((p) => p.id === meta.id);
  const middleCost = data.ter.median.at(-1);
  const sharpe = () =>
    point
      ? rankedEvidence({
          funds: category.risk.map((p) => ({ id: p.id, name: p.name, value: p.sharpe })), id: meta.id, measure: "Sharpe ratio, last three years", format: (v) => num(v),
          working: [{ formula: "Sharpe = (return a year − risk-free rate) ÷ volatility", filled: `(${pct(point.cagr, 2)} − ${pct(RISK_FREE_RATE, 2)}) ÷ ${pct(point.vol, 2)} = ${num(point.sharpe)}` }],
          facts: [["Return a year, full months", pct(point.cagr, 2)], ["Volatility", pct(point.vol, 2)], ["Based on", "36 monthly returns"]], method: "sharpe",
        })
      : null;
  const cost = () =>
    rankedEvidence({
      funds: category.rows.flatMap(({ fund: f }) => (f.ter === null ? [] : [{ id: f.id, name: f.name, value: f.ter }])), id: meta.id, measure: "Expense ratio, a year", format: (v) => `${num(v)}%`, lowerIsBetter: true,
      working: [{ formula: "Taken from the NAV a little each day", filled: `On ₹1,00,000 this is about ${rupees(meta.ter! * 1000)} a year` }],
      facts: [["Ranked", "Cheapest fund first"]], method: "cost",
    });
  const fall = (): Evidence => {
    const d = data.drawdown;
    return {
      measure: "Deepest fall from a high", title: meta.name, value: pct(d.max, 2),
      working: [
        { formula: "Fall = lowest NAV ÷ highest NAV before it − 1", filled: `${num(data.fallNav.trough, 4)} ÷ ${num(data.fallNav.peak, 4)} − 1 = ${pct(d.max, 2)}` },
        { formula: "Rise needed to recover = 1 ÷ (1 + fall) − 1", filled: pct(1 / (1 + d.max) - 1, 2) },
      ],
      facts: [
        ["Highest NAV before it", `₹${num(data.fallNav.peak, 4)} on ${day(d.peak)}`], ["Lowest NAV", `₹${num(data.fallNav.trough, 4)} on ${day(d.trough)}`],
        ["Back to the old high", d.recovered ? day(d.recovered) : "Not yet"], [`${data.benchmarkName}, its own deepest fall`, pct(data.benchmarkDrawdown.max, 2)],
      ],
      method: "drawdown",
    };
  };
  const stats = [
    { label: period === "3Y" ? "3Y return a year" : `${period} return`, value: pct(main.value), note: `${main.rank} of ${main.count} in category, Q${main.quartile}`, evidence: () => returnEvidence(category, meta.id, period) },
    { label: "Deepest fall", value: pct(data.drawdown.max), note: `Index ${pct(data.benchmarkDrawdown.max)}${data.benchmarkDrawdown.series.dates[0] > data.drawdown.series.dates[0] ? `, since ${data.benchmarkDrawdown.series.dates[0].slice(0, 4)}` : ""}`, evidence: fall },
    { label: "Sharpe ratio, 3Y", value: point ? num(point.sharpe) : "Too new", note: point ? `Risk-free rate ${pct(RISK_FREE_RATE)}` : "Needs three years of history", evidence: point ? sharpe : undefined },
    { label: "Yearly cost", value: given(meta.ter, (v) => `${num(v)}%`), note: given(middleCost, (v) => `Category median ${num(v)}%`, "Direct plan"), evidence: meta.ter === null ? undefined : cost },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-5 xl:col-span-2 xl:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="card px-4 py-4 sm:px-5">
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className="display mt-1 text-[1.75rem] leading-tight font-semibold">{s.evidence ? <EvidenceButton evidence={s.evidence}>{s.value}</EvidenceButton> : s.value}</dd>
          <dd className="mt-1 text-sm text-muted">{s.note}</dd>
        </div>
      ))}
    </dl>
  );
}

const percent0 = (v: number) => pct(v, 0);

function Rolling({ data }: { data: OverviewData }) {
  const [window, setWindow] = useState(data.rolling[36] ? "36" : "12");
  const set = data.rolling[window];
  if (!set) {
    return (
      <ChartCard className="xl:col-span-2" title="Rolling returns" method="rolling" reading="The return of every one-year holding period so far.">
        <NotShown>Not shown: this fund has less than a year of history.</NotShown>
      </ChartCard>
    );
  }
  return <RollingChart data={data} set={set} window={window} onWindow={setWindow} />;
}

function RollingChart({ data, set, window, onWindow }: { data: OverviewData; set: RollingSet; window: string; onWindow: (w: string) => void }) {
  const options = [
    { id: "12", name: "1Y" },
    { id: "36", name: "3Y" },
    { id: "60", name: "5Y" },
  ].map((o) => ({ ...o, disabled: !data.rolling[o.id] }));
  const name = options.find((o) => o.id === window)!.name;
  const lines = useMemo(
    () => [
      { name: data.meta.name, series: set.fund, color: COLORS.fund, width: 2.5 },
      { name: "Category median", series: set.median, color: COLORS.median },
      ...(set.benchmark.dates.length ? [{ name: data.benchmarkName, series: set.benchmark, color: COLORS.benchmark, dashed: true }] : []),
    ],
    [data, set],
  );
  const last = set.fund.dates.length - 1;
  const onIndex = valueOn(set.benchmark);
  const table = {
    head: ["Window ending", "Fund", "Category median", "Index"],
    rows: set.fund.dates
      .map((d, i) => [day(d), pct(set.fund.values[i]), pct(set.median.values[i]), given(onIndex(d), pct, "")])
      .filter((_, i) => (last - i) % 4 === 0)
      .reverse(),
  };
  return (
    <ChartCard
      className="xl:col-span-2"
      title={`Rolling ${name} returns`} anchor="Rolling returns" method="rolling"
      reading={`Each point is the return${window === "12" ? "" : " a year"} for someone who had held for ${Number(window) / 12} year${window === "12" ? "" : "s"} by that date. ${set.beat === null ? "" : `The fund beat its index in ${pct(set.beat, 0)} of the ${set.compared} windows that both cover.`}`}
      controls={<Segmented label="Holding period" options={options} value={window} onChange={onWindow} />}
      legend={lines}
      table={table}
      review={() => rollingReview(set, Number(window))}
      note={`One window a week.${lateIndex(data.benchmarkName, { dates: data.benchmarkDrawdown.series.dates, values: [] }, data.drawdown.series.dates[0])}`}
    >
      <LineChart lines={lines} format={pct} axisFormat={percent0} zeroLine label={`Rolling ${name} returns for ${data.meta.name}, its category median and index`} />
    </ChartCard>
  );
}

function RiskReturn({ data, category }: Props) {
  const own = category.risk.find((p) => p.id === data.meta.id);
  return (
    <ChartCard
      title="Return against risk, last three years" method="volatility"
      reading={own ? "Top left is best. This fund is named and outlined; select any other dot to open it." : "This fund is under three years old, so only its peers are shown."}
      table={{
        head: ["Fund", "3Y return a year", "Volatility", "Sharpe ratio", "Assets"],
        rows: [...category.risk].sort((a, b) => b.ret - a.ret).map((p) => [p.name, pct(p.ret), pct(p.vol), num(p.sharpe), given(p.aum, crore)]),
      }}
      review={() => riskReturnReview(category, data.meta.id)}
      note="Blue is a higher return quartile, red a lower one."
    >
      <RiskReturnChart points={category.risk} highlightId={data.meta.id} />
    </ChartCard>
  );
}
