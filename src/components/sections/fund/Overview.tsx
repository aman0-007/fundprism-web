"use client";

import { useMemo, useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { EvidenceButton } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import { RISK_FREE_RATE } from "@/lib/calculations/risk";
import type { OverviewData } from "@/lib/data/overview";
import { rankedEvidence, returnEvidence, type Evidence } from "@/lib/evidence";
import { crore, day, num, pct, rupees } from "@/lib/format";
import { CaptureCard, CostCard, DrawdownCard, RiskometerCard } from "./cards";

export function Overview({ data }: { data: OverviewData }) {
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <Summary data={data} />
      <Rolling data={data} />
      <RiskometerCard meta={data.meta} />
      <DrawdownCard meta={data.meta} benchmarkName={data.benchmarkName} drawdown={data.drawdown} benchmark={data.benchmarkDrawdown.series} />
      <RiskReturn data={data} />
      <CaptureCard name={data.meta.name} capture={data.capture} tooNew={!data.threeYear} />
      <CostCard meta={data.meta} ter={data.ter} median={data.terMedian} />
      <Manager data={data} />
    </div>
  );
}

function Summary({ data }: { data: OverviewData }) {
  const { threeYear, oneYear, meta } = data;
  const main = threeYear ?? oneYear;
  const point = data.risk.find((p) => p.id === meta.id);
  const peersNow = data.risk;
  const sharpe = () =>
    point
      ? rankedEvidence({
          funds: peersNow.map((p) => ({ id: p.id, name: p.name, value: p.sharpe })), id: meta.id, measure: "Sharpe ratio, last three years", format: (v) => num(v),
          working: [{ formula: "Sharpe = (return a year − risk-free rate) ÷ volatility", filled: `(${pct(point.ret, 2)} − ${pct(RISK_FREE_RATE, 2)}) ÷ ${pct(point.vol, 2)} = ${num(point.sharpe)}` }],
          facts: [["Return a year", pct(point.ret, 2)], ["Volatility", pct(point.vol, 2)], ["Based on", "36 monthly returns"]], method: "sharpe",
        })
      : null;
  const cost = () =>
    rankedEvidence({
      funds: data.peers.funds.map((f) => ({ id: f.id, name: f.name, value: f.ter })), id: meta.id, measure: "Expense ratio, a year", format: (v) => `${num(v)}%`, lowerIsBetter: true,
      working: [{ formula: "Taken from the NAV a little each day", filled: `On ₹1,00,000 this is about ${rupees(meta.ter * 1000)} a year` }],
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
    { label: threeYear ? "3Y return a year" : "1Y return", value: pct(main.value), note: `${main.rank} of ${main.count} in category, Q${main.quartile}`, evidence: () => returnEvidence(data.peers, meta.id, threeYear ? "3Y" : "1Y") },
    { label: "Deepest fall", value: pct(data.drawdown.max), note: `Index ${pct(data.benchmarkDrawdown.max)}`, evidence: fall },
    { label: "Sharpe ratio, 3Y", value: point ? num(point.sharpe) : "Too new", note: point ? `Risk-free rate ${pct(RISK_FREE_RATE)}` : "Needs three years of history", evidence: point ? sharpe : undefined },
    { label: "Yearly cost", value: `${num(meta.ter)}%`, note: `Category median ${num(data.terMedian.values.at(-1)!)}%`, evidence: cost },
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
      note="Blue is a higher return quartile, red a lower one."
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
            <div className="mt-2 h-6 rounded-[4px] bg-mist">
              <div className="h-full rounded-[4px]" style={{ width: `${(Math.abs(r.value) / top) * 100}%`, background: r.color }} />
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
