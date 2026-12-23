"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart, type Line } from "@/components/charts/LineChart";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import type { RollingRisk } from "@/lib/calculations/market-risk";
import type { RiskData } from "@/lib/data/tabs/risk";
import { binEvidence, fallEvidence, measureEvidence, stressEvidence, tailEvidence } from "@/lib/evidence/risk";
import { fallsReview, histogramReview, rollingRiskReview, stressReview, tailReview } from "@/lib/reviews/risk";
import { day, duration, given, monthYear, num, pct, points, rupees } from "@/lib/format";
import { CaptureCard, DrawdownCard, RiskometerCard } from "../cards";
import type { TabProps } from "../FundView";
import { Facts, NotShown, TabGrid, two, whole, wide } from "./shared";

export function RiskTab({ data, category }: TabProps<RiskData>) {
  return (
    <TabGrid>
      <Now data={data} />
      <RiskometerCard meta={data.meta} category={category} />
      <DrawdownCard
        meta={data.meta}
        benchmarkName={data.benchmarkName}
        drawdown={data.drawdown}
        benchmark={data.benchmarkDrawdown}
      />
      <Falls data={data} />
      <Stress data={data} />
      <Rolling data={data} />
      <Histogram data={data} />
      <TailLosses data={data} />
      <Capture data={data} category={category} />
    </TabGrid>
  );
}

function Now({ data }: { data: RiskData }) {
  const { now, meta } = data;
  if (!now) return null;
  const own = now.funds.find((f) => f.id === meta.id)!;
  const span = now.months === 36 ? "three years" : "year";
  return (
    <section className={wide}>
      <h3 className="text-lg leading-snug">Risk in five numbers</h3>
      <p className="mt-1 mb-4 text-sm text-muted">From the last {span} of monthly returns. Select a number to see where it came from.</p>
      <Facts
        items={[
          { label: "Volatility", value: two(own.volatility), note: `Index ${two(now.benchmark.volatility)}`, evidence: () => measureEvidence(data, "volatility") },
          { label: "Sharpe ratio", value: num(own.sharpe), note: `Index ${num(now.benchmark.sharpe)}`, evidence: () => measureEvidence(data, "sharpe") },
          { label: "Alpha", value: points(own.alpha, 2), note: "A year", evidence: () => measureEvidence(data, "alpha") },
          { label: "Beta", value: num(own.beta), note: "Index is 1", evidence: () => measureEvidence(data, "beta") },
          { label: "Tracking error", value: two(own.trackingError), note: "Distance from the index", evidence: () => measureEvidence(data, "trackingError") },
        ]}
      />
    </section>
  );
}

function Falls({ data }: { data: RiskData }) {
  const show = useEvidence();
  const { falls } = data;
  const recovered = falls.filter((f) => f.daysUp !== null);
  const slowest = recovered.length ? Math.max(...recovered.map((f) => f.daysUp!)) : 0;
  const names = falls.map((f) => `${monthYear(f.trough)}, ${pct(f.depth)}`);
  return (
    <ChartCard
      title="How long the five worst falls lasted" method="drawdown"
      reading={`Days going down, then days getting back to the old high.${slowest ? ` The slowest recovery took ${duration(slowest)}.` : ""}`}
      legend={[{ name: "Falling", color: COLORS.below }, { name: "Recovering", color: COLORS.fund }]}
      table={{
        head: ["From", "Lowest on", "Depth", "Days down", "Recovered on", "Days to recover"],
        rows: falls.map((f) => [day(f.peak), day(f.trough), pct(f.depth), f.daysDown, f.recovered ? day(f.recovered) : "Not yet", f.daysUp ?? "Not yet"]),
      }}
      review={() => fallsReview(data)}
      note={falls.some((f) => f.daysUp === null) ? "A fall with no blue bar has not recovered yet. Select a fall for the detail." : "Calendar days. Select a fall for the detail."}
    >
      <BarChart
        horizontal
        stacked
        categories={names}
        series={[
          { name: "Falling", values: falls.map((f) => f.daysDown), color: COLORS.below },
          { name: "Recovering", values: falls.map((f) => f.daysUp), color: COLORS.fund },
        ]}
        format={(v) => `${v} days`}
        axisFormat={String}
        height={270}
        onSelect={(i) => show(fallEvidence(data, i))}
        label="Length of the five deepest falls and their recoveries, in days"
      />
    </ChartCard>
  );
}

function Stress({ data }: { data: RiskData }) {
  const show = useEvidence();
  const rows = data.stress.filter((r) => r.fund !== null || r.benchmark !== null || r.median !== null);
  const estimate = rows.find((r) => r.sensitivity);
  if (!rows.length) return null;
  const dates = (r: RiskData["stress"][number]) => (r.detail ? r.detail.split("|").map(day).join(" to ") : "Estimate");
  return (
    <ChartCard
      // Without the riskometer beside it, this card fills the row.
      className={data.meta.riskometer ? "" : wide}
      title="Behaviour in bad markets" method="stress"
      reading={estimate ? `Real falls since 2013, and one estimate: a 55% index fall × the fund’s recent beta of ${num(estimate.sensitivity![0])}.` : "Real falls since 2013."}
      legend={[{ name: "Fund", color: COLORS.fund }, { name: data.benchmarkName, color: COLORS.benchmark }]}
      table={{
        head: ["Event", "Dates", "Fund", "Index", "Category median"],
        rows: rows.map((r) => [r.name, dates(r), r.fund === null ? "Too new" : two(r.fund), given(r.benchmark, two, "No prices"), r.median === null ? "" : two(r.median)]),
      }}
      review={() => stressReview(data)}
      note="A missing bar means no prices that far back. Select an event for the detail."
    >
      <BarChart
        horizontal
        categories={rows.map((r) => r.name)}
        heading={(i) => `${rows[i].name}<br><span style="font-weight:400">${dates(rows[i])}</span>`}
        series={[
          { name: "Fund", values: rows.map((r) => r.fund), color: COLORS.fund },
          { name: "Index", values: rows.map((r) => r.benchmark), color: COLORS.benchmark },
        ]}
        format={pct}
        axisFormat={whole}
        height={300}
        onSelect={(i) => show(stressEvidence(data, data.stress.indexOf(rows[i])))}
        label="Fund and index returns in past market falls and one modelled shock"
      />
    </ChartCard>
  );
}

type Measure = "volatility" | "sharpe" | "alpha" | "beta" | "trackingError";
const MEASURES: { id: Measure; name: string }[] = [
  { id: "volatility", name: "Volatility" },
  { id: "sharpe", name: "Sharpe" },
  { id: "alpha", name: "Alpha" },
  { id: "beta", name: "Beta" },
  { id: "trackingError", name: "Tracking error" },
];

function Rolling({ data }: { data: RiskData }) {
  const [measure, setMeasure] = useState<Measure>("volatility");
  const [window, setWindow] = useState<"12" | "36">(data.rolling["36"] ? "36" : "12");
  const r = data.rolling[window];
  const view = useMemo(() => r && describe(r, measure, data), [r, measure, data]);
  const years = window === "12" ? "one year" : "three years";
  if (!r || !view) {
    return (
      <ChartCard className={wide} title="Is the risk changing?" method="volatility" reading="Rolling risk measures.">
        <NotShown>Not shown: the fund and its index need more than a year of history in common.</NotShown>
      </ChartCard>
    );
  }
  return (
    <ChartCard
      className={wide}
      title="Is the risk changing?" method={measure === "trackingError" ? "tracking" : measure}
      reading={view.reading}
      controls={
        <div className="flex max-w-full flex-wrap gap-2">
          <Segmented label="Measure" options={MEASURES} value={measure} onChange={setMeasure} />
          <Segmented
            label="Window"
            options={[{ id: "12", name: "1Y window" }, { id: "36", name: "3Y window", disabled: !data.rolling["36"] }]}
            value={window}
            onChange={setWindow}
          />
        </div>
      }
      legend={view.lines.length > 1 ? view.lines : undefined}
      table={{ head: ["Month", ...view.lines.map((l) => l.name)], rows: r.dates.map((d, i) => [monthYear(d), ...view.lines.map((l) => view.format(l.series.values[i]))]).reverse() }}
      review={() => rollingRiskReview(r, measure, data, Number(window))}
      note={`Each point uses the ${years} of monthly returns before it.`}
    >
      <LineChart lines={view.lines} format={view.format} reference={view.reference} zeroLine={view.zero} label={`Rolling ${measure} over ${years}`} />
    </ChartCard>
  );
}

function describe(r: RollingRisk, measure: Measure, data: RiskData) {
  const line = (name: string, values: number[], own = true): Line => ({ name, series: { dates: r.dates, values }, color: own ? COLORS.fund : COLORS.benchmark, dashed: !own });
  const own = r[measure];
  const percent = pct;
  const now = own.at(-1)!;
  const trend = now > own[0] ? "up from" : "down from";
  const fund = data.meta.name;
  switch (measure) {
    case "volatility":
      return { lines: [line(fund, own), line(data.benchmarkName, r.benchmarkVolatility, false)], format: percent, zero: false, reference: undefined, reading: `How much returns swing in a year. Now ${percent(now)}, ${trend} ${percent(own[0])} at the start; the index is at ${percent(r.benchmarkVolatility.at(-1)!)}.` };
    case "sharpe":
      return { lines: [line(fund, own), line(data.benchmarkName, r.benchmarkSharpe, false)], format: (v: number) => num(v), zero: true, reference: undefined, reading: `Return above the risk-free rate for each unit of volatility. Now ${num(now)}, against ${num(r.benchmarkSharpe.at(-1)!)} for the index.` };
    case "alpha":
      return { lines: [line(fund, own)], format: percent, zero: true, reference: undefined, reading: `Yearly return beyond what the fund’s market exposure explains. Now ${points(now, 2)}; above zero in ${whole(own.filter((v) => v > 0).length / own.length)} of windows.` };
    case "beta":
      return { lines: [line(fund, own)], format: (v: number) => num(v), zero: false, reference: { value: 1, name: "Moves with the index" }, reading: `A beta of ${num(now)} means the fund has moved about ${num(now)}% for every 1% move in its index.` };
    case "trackingError":
      return { lines: [line(fund, own)], format: percent, zero: false, reference: undefined, reading: `How far monthly returns stray from the index, per year. Now ${percent(now)}. Low means the fund behaves much like its index.` };
  }
}

function Histogram({ data }: { data: RiskData }) {
  const show = useEvidence();
  const h = data.histogram;
  const dp = 0;
  const count = (v: number) => `${v} months`;
  const shape = h.skew < -0.25 ? "The bad months stretch further than the good ones." : h.skew > 0.25 ? "The good months stretch further than the bad ones." : "Good and bad months are spread fairly evenly.";
  return (
    <ChartCard
      title="Spread of monthly returns" method="histogram"
      reading={`Best month ${pct(h.best)}, worst ${pct(h.worst)}. ${shape}`}
      table={{ head: ["Monthly return", "Months"], rows: h.bins.map((b) => [`${pct(b.from, dp)} to ${pct(b.to, dp)}`, b.count]) }}
      review={() => histogramReview(data)}
      note={`${h.months} months. Skew ${num(h.skew)}. Select a bar to see its months.`}
    >
      <BarChart
        categories={h.bins.map((b) => pct(b.from, dp))}
        heading={(i) => `${pct(h.bins[i].from, dp)} to ${pct(h.bins[i].to, dp)}`}
        series={[{ name: "Months", color: COLORS.fund, values: h.bins.map((b) => b.count) }]}
        format={count}
        axisFormat={String}
        height={280}
        onSelect={(i) => show(binEvidence(data, i))}
        label="Number of months in each band of monthly return"
      />
      <p className="text-center text-sm text-muted">Monthly return, from the lower edge of each bar</p>
    </ChartCard>
  );
}

const STAKE = 100_000;

function TailLosses({ data }: { data: RiskData }) {
  const [horizon, setHorizon] = useState<"day" | "month">("month");
  const t = data.tail[horizon];
  const rows = [
    { level: "p95", kind: "var", name: "VaR 95%", value: t.p95.var, note: "Exceeded 1 time in 20" },
    { level: "p95", kind: "cvar", name: "CVaR 95%", value: t.p95.cvar, note: "Average of that worst 5%" },
    { level: "p99", kind: "var", name: "VaR 99%", value: t.p99.var, note: "Exceeded 1 time in 100" },
    { level: "p99", kind: "cvar", name: "CVaR 99%", value: t.p99.cvar, note: "Average of that worst 1%" },
  ] as const;
  // A "loss" is negative when even a bad stretch ended higher.
  const top = Math.max(...rows.map((r) => Math.abs(r.value)));
  return (
    <ChartCard
      title="Size of a bad loss" method="var"
      reading={
        t.p95.var > 0
          ? `In 19 of 20 ${horizon}s, ₹1,00,000 lost less than ${rupees(t.p95.var * STAKE)}.`
          : `Even in the worst 1 in 20 ${horizon}s, the fund did not lose money.`
      }
      controls={<Segmented label="Horizon" options={[{ id: "day", name: "One day" }, { id: "month", name: "One month" }]} value={horizon} onChange={setHorizon} />}
      table={{ head: ["Measure", "Loss", "On ₹1,00,000"], rows: rows.map((r) => [r.name, two(r.value), rupees(r.value * STAKE)]) }}
      review={() => tailReview(data, horizon)}
      note={`From ${t.count.toLocaleString("en-IN")} past ${horizon === "day" ? "days" : "overlapping 21-day stretches"}. Future losses can be larger. Select a figure to see where it came from.`}
    >
      <ul className="space-y-5 py-4">
        {rows.map((r) => (
          <li key={r.name}>
            <p className="flex justify-between gap-4 text-sm">
              <span><span className="font-semibold">{r.name}</span> <span className="text-muted">{r.note}</span></span>
              <span className="text-base leading-none font-semibold"><EvidenceButton evidence={() => tailEvidence(data, horizon, r.level, r.kind)}>{r.value >= 0 ? two(r.value) : `${two(-r.value)} gain`}</EvidenceButton></span>
            </p>
            <div className="mt-2 h-4 rounded-[4px] bg-mist">
              <div className="h-full rounded-[4px]" style={{ width: `${(Math.abs(r.value) / top) * 100}%`, background: r.value >= 0 ? COLORS.below : COLORS.fund }} />
            </div>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

function Capture({ data, category }: TabProps<RiskData>) {
  const [span, setSpan] = useState<"36" | "all">("36");
  return (
    <CaptureCard
      name={data.meta.name}
      className={wide}
      capture={data.capture[span]}
      peers={span === "36" ? { view: category, id: data.meta.id } : undefined}
      tooNew={data.paired < 36}
      months={span === "36" ? 36 : data.paired}
      controls={<Segmented label="Period" options={[{ id: "36", name: "3Y" }, { id: "all", name: "Full history", disabled: data.paired <= 36 }]} value={span} onChange={setSpan} />}
    />
  );
}
