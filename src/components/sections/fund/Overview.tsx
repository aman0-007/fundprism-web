"use client";

import { useMemo, useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import { RISK_FREE_RATE } from "@/lib/calculations/risk";
import type { OverviewData } from "@/lib/data/overview";
import { crore, day, num, pct } from "@/lib/format";
import { CaptureCard, CostCard, DrawdownCard, RiskometerCard } from "./cards";

export function Overview({ data }: { data: OverviewData }) {
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <Summary data={data} />
      <Rolling data={data} />
      <RiskometerCard meta={data.meta} />
      <DrawdownCard meta={data.meta} benchmarkName={data.benchmarkName} drawdown={data.drawdown} benchmark={data.benchmarkDrawdown.series} />
      <RiskReturn data={data} />
      <CaptureCard capture={data.capture} tooNew={!data.threeYear} />
      <CostCard meta={data.meta} ter={data.ter} median={data.terMedian} />
      <Manager data={data} />
    </div>
  );
}

function Summary({ data }: { data: OverviewData }) {
  const { threeYear, oneYear, meta } = data;
  const main = threeYear ?? oneYear;
  const point = data.risk.find((p) => p.id === meta.id);
  const stats = [
    { label: threeYear ? "3Y return a year" : "1Y return", value: pct(main.value), note: `${main.rank} of ${main.count} in category, Q${main.quartile}` },
    { label: "Deepest fall", value: pct(data.drawdown.max), note: `Index ${pct(data.benchmarkDrawdown.max)}` },
    { label: "Sharpe ratio, 3Y", value: point ? num(point.sharpe) : "Too new", note: point ? `Risk-free rate ${pct(RISK_FREE_RATE)}` : "Needs three years of history" },
    { label: "Yearly cost", value: `${num(meta.ter)}%`, note: `Category median ${num(data.terMedian.values.at(-1)!)}%` },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 xl:col-span-2 xl:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label}>
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className="wide text-3xl font-semibold">{s.value}</dd>
          <dd className="text-sm text-muted">{s.note}</dd>
        </div>
      ))}
    </dl>
  );
}

const percent0 = (v: number) => pct(v, 0);

function Rolling({ data }: { data: OverviewData }) {
  const [window, setWindow] = useState(data.rolling[36] ? "36" : "12");
  const options = [
    { id: "12", name: "1Y" },
    { id: "36", name: "3Y" },
    { id: "60", name: "5Y" },
  ].map((o) => ({ ...o, disabled: !data.rolling[o.id] }));
  const set = data.rolling[window]!;
  const name = options.find((o) => o.id === window)!.name;
  const lines = useMemo(
    () => [
      { name: data.meta.name, series: set.fund, color: COLORS.fund, width: 2.5 },
      { name: "Category median", series: set.median, color: COLORS.median },
      { name: data.benchmarkName, series: set.benchmark, color: COLORS.benchmark, dashed: true },
    ],
    [data, set],
  );
  const last = set.fund.dates.length - 1;
  const table = {
    head: ["Window ending", "Fund", "Category median", "Index"],
    rows: set.fund.dates
      .map((d, i) => [day(d), pct(set.fund.values[i]), pct(set.median.values[i]), pct(set.benchmark.values[i])])
      .filter((_, i) => (last - i) % 4 === 0)
      .reverse(),
  };
  return (
    <ChartCard
      className="xl:col-span-2"
      title={`Rolling ${name} returns`} method="rolling"
      reading={`Each point is the return${window === "12" ? "" : " a year"} for someone who had held for ${Number(window) / 12} year${window === "12" ? "" : "s"} by that date. The fund beat its index in ${pct(set.beat, 0)} of ${set.fund.dates.length} windows.`}
      controls={<Segmented label="Holding period" options={options} value={window} onChange={setWindow} />}
      legend={lines}
      table={table}
      note="One window a week."
    >
      <LineChart lines={lines} format={pct} axisFormat={percent0} zeroLine label={`Rolling ${name} returns for ${data.meta.name}, its category median and index`} />
    </ChartCard>
  );
}

function RiskReturn({ data }: { data: OverviewData }) {
  const own = data.risk.find((p) => p.id === data.meta.id);
  return (
    <ChartCard
      title="Return against risk, last three years" method="volatility"
      reading={own ? "Top left is best. This fund is named and outlined; select any other dot to open it." : "This fund is under three years old, so only its peers are shown."}
      table={{
        head: ["Fund", "3Y return a year", "Volatility", "Sharpe ratio", "Assets"],
        rows: [...data.risk].sort((a, b) => b.ret - a.ret).map((p) => [p.name, pct(p.ret), pct(p.vol), num(p.sharpe), crore(p.aum)]),
      }}
      note="Blue is a higher return quartile, orange a lower one."
    >
      <RiskReturnChart points={data.risk} highlightId={data.meta.id} />
    </ChartCard>
  );
}

function Manager({ data }: { data: OverviewData }) {
  const { tenure: t, meta } = data;
  const rows = [
    { name: "Fund", value: t.fund, color: COLORS.fund },
    { name: data.benchmarkName, value: t.benchmark, color: COLORS.benchmark },
  ];
  const top = Math.max(...rows.map((r) => Math.abs(r.value)));
  return (
    <ChartCard
      title={`Run by ${meta.manager} for ${t.years < 1 ? `${Math.max(1, Math.round(t.years * 12))} months` : `${t.years.toFixed(1)} years`}`}
      reading={
        meta.managerSince === meta.launchDate
          ? "The same manager has run the fund since it launched."
          : t.years < 3
          ? "A short spell. Most of the fund’s longer record belongs to someone else."
          : "Returns from before this date belong to an earlier manager."
      }
      table={{ head: ["Since " + day(t.from), t.annual ? "Return a year" : "Return"], rows: rows.map((r) => [r.name, pct(r.value, 2)]) }}
      note={`Since ${day(t.from)}${t.annual ? ", return a year" : ", total return"}.`}
    >
      <div className="space-y-6 py-5">
        {rows.map((r) => (
          <div key={r.name}>
            <p className="flex justify-between text-sm">
              <span className="font-semibold">{r.name}</span>
              <span className="text-lg leading-none font-semibold">{pct(r.value, 2)}</span>
            </p>
            <div className="mt-2 h-6 bg-mist">
              <div className="h-full rounded-r-[4px]" style={{ width: `${(Math.abs(r.value) / top) * 100}%`, background: r.color }} />
            </div>
          </div>
        ))}
        <p>
          Under this manager the fund is <strong>{num(Math.abs(t.fund - t.benchmark) * 100, 2)} points{t.annual ? " a year" : ""}</strong>{" "}
          {t.fund >= t.benchmark ? "ahead of" : "behind"} its index.
        </p>
      </div>
    </ChartCard>
  );
}
