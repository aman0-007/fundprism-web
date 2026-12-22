"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { DonutChart } from "@/components/charts/DonutChart";
import { LineChart } from "@/components/charts/LineChart";
import { ShareBars } from "@/components/charts/ShareBars";
import { YieldCurveChart } from "@/components/charts/YieldCurveChart";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS, STEPS, heatColor } from "@/config/theme";
import type { Compared, DebtView, EquityView, HoldingRow, PortfolioData } from "@/lib/data/tabs/portfolio";
import { day, monthYear, num, pct, points } from "@/lib/format";
import { Facts, TabGrid, two, whole, wide } from "./shared";

export function PortfolioTab({ data }: { data: PortfolioData }) {
  const { equity, debt } = data;
  const top10 = data.trend.top10.at(-1)!;
  return (
    <TabGrid>
      <Facts
        items={[
          { label: debt ? "Bonds held" : "Companies held", value: String(data.count), note: `On ${day(data.asOf)}` },
          { label: "In the ten largest", value: pct(top10) },
          { label: "Active share", value: whole(data.activeShare), note: "Part that differs from the index" },
          debt
            ? { label: "Yield to maturity", value: two(debt.yield.fund), note: `Index ${two(debt.yield.benchmark)}` }
            : { label: "Yearly turnover", value: whole(data.trend.turnover.at(-1)!), note: "Share of the fund traded in 12 months" },
        ]}
      />
      <Allocation data={data} />
      <TopHoldings data={data} />
      {equity && <CompanySize data={data} equity={equity} />}
      {debt && <Credit data={data} debt={debt} />}
      <Sectors data={data} />
      {equity && <EquityCards data={data} equity={equity} />}
      {debt && <DebtCards data={data} debt={debt} />}
      <Trends data={data} />
    </TabGrid>
  );
}

const comparedTable = (first: string, rows: Compared[], format = pct) => ({
  head: [first, "Fund", "Index", "Difference"],
  rows: rows.map((r) => [r.name, format(r.fund), format(r.benchmark), points(r.fund - r.benchmark)]),
});

function Allocation({ data }: { data: PortfolioData }) {
  const slices = useMemo(() => {
    const government = data.sectors.find((s) => s.name === "Government")?.fund ?? 0;
    const invested = 1 - data.cash;
    return data.debt
      ? [
          { name: "Company and bank bonds", value: invested - government, color: COLORS.fund },
          { name: "Government bonds", value: government, color: COLORS.green },
          { name: "Cash", value: data.cash, color: COLORS.median },
        ]
      : [
          { name: "Shares", value: invested, color: COLORS.fund },
          { name: "Bonds", value: 0, color: COLORS.green },
          { name: "Cash", value: data.cash, color: COLORS.median },
        ];
  }, [data]);
  return (
    <ChartCard title="What the money is in" method="weights" reading={`${pct(1 - data.cash)} is invested and ${pct(data.cash)} is held as cash.`} table={{ head: ["Type", "Share"], rows: slices.map((s) => [s.name, two(s.value)]) }}>
      <DonutChart slices={slices} label={slices.map((s) => `${s.name} ${pct(s.value)}`).join(", ")} />
    </ChartCard>
  );
}

function TopHoldings({ data }: { data: PortfolioData }) {
  return (
    <ChartCard
      className="xl:row-span-2"
      title="Ten largest holdings" method="weights"
      reading="The dashed mark is the holding’s weight in the index. A bar past it is a deliberate extra bet."
      table={{ head: ["Holding", "Sector", "Fund", "Index"], rows: data.top.map((h) => [h.name, h.sector, two(h.weight), two(h.benchmark)]) }}
    >
      <WeightList rows={data.top} />
    </ChartCard>
  );
}

function WeightList({ rows }: { rows: HoldingRow[] }) {
  const top = Math.max(...rows.flatMap((r) => [r.weight, r.benchmark]));
  return (
    <ol className="space-y-2.5 py-1 text-sm">
      {rows.map((r) => (
        <li key={r.name} className="grid grid-cols-[minmax(0,10.5rem)_1fr_3rem] items-center gap-3">
          <span className="leading-tight"><span className="block font-medium">{r.name}</span><span className="text-xs text-muted">{r.sector}</span></span>
          <span aria-hidden="true" className="relative h-4 rounded-[4px] bg-mist">
            <span className="block h-full rounded-[4px] bg-[var(--c-fund)]" style={{ width: `${(r.weight / top) * 100}%` }} />
            {r.benchmark > 0 && <span className="absolute -inset-y-1 border-l-2 border-dashed border-ink" style={{ left: `min(${(r.benchmark / top) * 100}%, calc(100% - 2px))` }} />}
          </span>
          <span className="text-right font-semibold">{pct(r.weight)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Fund and index weights side by side, one pair of bars per group. */
function CompareBars({ rows, benchmarkName, label, height }: { rows: Compared[]; benchmarkName: string; label: string; height: number }) {
  return (
    <BarChart
      horizontal
      showValues
      categories={rows.map((r) => r.name)}
      series={[{ name: "Fund", values: rows.map((r) => r.fund), color: COLORS.fund }, { name: benchmarkName, values: rows.map((r) => r.benchmark), color: COLORS.benchmark }]}
      format={pct}
      axisFormat={whole}
      height={height}
      label={label}
    />
  );
}
const pair = (benchmarkName: string) => [{ name: "Fund", color: COLORS.fund }, { name: benchmarkName, color: COLORS.benchmark }];

function Sectors({ data }: { data: PortfolioData }) {
  const by = [...data.sectors].sort((a, b) => b.fund - b.benchmark - (a.fund - a.benchmark));
  const [most, least] = [by[0], by[by.length - 1]];
  return (
    <ChartCard
      className={wide}
      title={data.debt ? "Who the fund lends to" : "Sectors against the index"} method="weights"
      reading={`Biggest extra bet: ${most.name.toLowerCase()} (${points(most.fund - most.benchmark)}). Most avoided: ${least.name.toLowerCase()} (${points(least.fund - least.benchmark)}).`}
      legend={pair(data.benchmarkName)}
      table={comparedTable(data.debt ? "Issuer type" : "Sector", data.sectors)}
    >
      <CompareBars rows={data.sectors} benchmarkName={data.benchmarkName} height={60 + data.sectors.length * 46} label="Weights by sector for the fund and its index" />
    </ChartCard>
  );
}

function EquityCards({ data, equity }: { data: PortfolioData; equity: EquityView }) {
  return (
    <>
      <StyleBox equity={equity} />
      <Factors data={data} equity={equity} />
      <Drift data={data} equity={equity} />
      <Valuation data={data} equity={equity} />
    </>
  );
}

function CompanySize({ data, equity }: { data: PortfolioData; equity: EquityView }) {
  const rows = (["fund", "benchmark"] as const).map((k) => ({
    name: k === "fund" ? data.meta.name : data.benchmarkName,
    parts: [
      ...equity.caps.map((c, i) => ({ name: c.name, value: c[k], color: STEPS[i].fill, text: STEPS[i].text })),
      { name: "Cash", value: k === "fund" ? data.cash : 0, color: STEPS[3].fill, text: STEPS[3].text },
    ],
  }));
  const small = equity.caps[2];
  return (
    <ChartCard
      title="Size of the companies held" method="weights"
      reading={`Small companies make up ${pct(small.fund)} of the fund and ${pct(small.benchmark)} of its index. Smaller companies usually move more.`}
      table={comparedTable("Company size", equity.caps)}
    >
      <ShareBars rows={rows} />
    </ChartCard>
  );
}

const STYLE_NAMES = ["Value", "Blend", "Growth"];
const CAP_NAMES = ["Large", "Mid", "Small"];

function StyleBox({ equity }: { equity: EquityView }) {
  const top = Math.max(...equity.box.map((b) => b.fund));
  const main = equity.box.find((b) => b.fund === top)!;
  return (
    <ChartCard
      title="Style box" method="style"
      reading={`The largest share is in ${main.cap.toLowerCase()} ${main.style.toLowerCase()} companies. Value companies are cheap for their earnings; growth companies are expensive.`}
      table={{ head: ["Box", "Fund", "Index"], rows: equity.box.map((b) => [`${b.cap}, ${b.style.toLowerCase()}`, pct(b.fund), pct(b.benchmark)]) }}
      note="Share of the money in shares."
    >
      <table className="mx-auto w-full max-w-md table-fixed border-separate border-spacing-1 py-2 text-center">
        <thead>
          <tr><td className="w-14" />{STYLE_NAMES.map((s) => <th key={s} scope="col" className="pb-1 text-sm font-semibold">{s}</th>)}</tr>
        </thead>
        <tbody>
          {CAP_NAMES.map((cap) => (
            <tr key={cap}>
              <th scope="row" className="text-left text-sm font-semibold">{cap}</th>
              {STYLE_NAMES.map((style) => {
                const b = equity.box.find((x) => x.cap === cap && x.style === style)!;
                const c = heatColor(b.fund / Math.max(top, 0.3));
                return <td key={style} title={`Index ${pct(b.benchmark)}`} className="h-16 rounded-[3px] text-lg font-semibold" style={{ background: c.fill, color: c.text }}>{whole(b.fund)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </ChartCard>
  );
}

function Drift({ data, equity }: { data: PortfolioData; equity: EquityView }) {
  const [by, setBy] = useState<"style" | "size">("size");
  const { dates } = equity.drift;
  const lines = useMemo(() => {
    const parts = Object.entries(equity.drift[by]);
    return parts.map(([name, values], i) => ({ name: name[0].toUpperCase() + name.slice(1), series: { dates, values }, color: STEPS[i].fill, stack: "mix", width: 0 }));
  }, [equity, by, dates]);
  const moves = Object.entries(equity.drift[by]).map(([name, v]) => ({ name, change: v.at(-1)! - v[0], from: v[0], to: v.at(-1)! })).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const m = moves[0];
  const verdict = Math.abs(m.change) > 0.15 ? "That is a real change of style." : Math.abs(m.change) > 0.07 ? "That is a moderate shift." : "The fund has kept its style.";
  return (
    <ChartCard
      className={wide}
      title="Has the style changed?" method="style"
      reading={`Largest change: ${m.name}${by === "size" ? " companies" : ""} went from ${whole(m.from)} to ${whole(m.to)} of the money in shares. ${verdict}`}
      controls={<Segmented label="Split by" options={[{ id: "size", name: "Company size" }, { id: "style", name: "Style" }]} value={by} onChange={setBy} />}
      legend={lines}
      table={{ head: ["Month", ...lines.map((l) => l.name)], rows: dates.map((d, i) => [monthYear(d), ...lines.map((l) => pct(l.series.values[i]))]).reverse() }}
    >
      <LineChart lines={lines} format={pct} axisFormat={whole} min={0} max={1} height={300} label={`Portfolio split by ${by} over time for ${data.meta.name}`} />
    </ChartCard>
  );
}

function Factors({ data, equity }: { data: PortfolioData; equity: EquityView }) {
  const rows = equity.factors.map((f) => ({ ...f, tilt: f.fund - f.benchmark }));
  const strongest = rows.reduce((a, b) => (Math.abs(b.tilt) > Math.abs(a.tilt) ? b : a));
  const format = (v: number) => `${v > 0 ? "+" : ""}${num(v)}`;
  return (
    <ChartCard
      title="Which traits the fund leans towards" method="factors"
      reading={`Compared with the index. The strongest lean is ${strongest.tilt > 0 ? "towards" : "away from"} ${strongest.name.split(" (")[0].toLowerCase()}.`}
      table={{ head: ["Trait", "Fund", "Index", "Lean"], rows: rows.map((r) => [r.name, num(r.fund), num(r.benchmark), format(r.tilt)]) }}
      note="In standard deviations across all 90 companies. Under 0.1 is small."
    >
      <BarChart
        horizontal
        showValues
        categories={rows.map((r) => r.name.split(" (")[0])}
        heading={(i) => rows[i].name}
        series={[{ name: `Lean against ${data.benchmarkName}`, color: COLORS.fund, negativeColor: COLORS.below, values: rows.map((r) => r.tilt) }]}
        format={format}
        height={270}
        label="Factor exposure of the fund compared with its index"
      />
    </ChartCard>
  );
}

function Valuation({ data, equity }: { data: PortfolioData; equity: EquityView }) {
  const [pe] = equity.valuation;
  const gap = pe.fund / pe.benchmark - 1;
  return (
    <ChartCard
      className={wide}
      title="How expensive the holdings are" method="valuation"
      reading={`On earnings, the holdings are ${whole(Math.abs(gap))} ${gap >= 0 ? "more expensive" : "cheaper"} than the index.`}
      table={{ head: ["Measure", "Fund", "Index", "Category median"], rows: equity.valuation.map((v) => [v.name, num(v.fund, 1), num(v.benchmark, 1), num(v.median, 1)]) }}
      note="Portfolio averages are taken through total earnings and book value."
    >
      <div className="space-y-6 py-2">
        {equity.valuation.map((v) => {
          const items = [
            { name: "Fund", value: v.fund, color: COLORS.fund },
            { name: data.benchmarkName, value: v.benchmark, color: COLORS.benchmark },
            { name: "Category median", value: v.median, color: COLORS.median },
          ];
          const top = Math.max(...items.map((i) => i.value));
          return (
            <div key={v.name}>
              <p className="text-sm font-semibold">{v.name}</p>
              {items.map((i) => (
                <div key={i.name} className="mt-1.5 grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
                  <span>{i.name}</span>
                  <span className="h-3.5"><span className="block h-full rounded-[4px]" style={{ width: `${(i.value / top) * 100}%`, background: i.color }} /></span>
                  <span className="text-right font-semibold">{num(i.value, 1)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}

function Credit({ data, debt }: { data: PortfolioData; debt: DebtView }) {
  const low = debt.ratings[3];
  return (
    <ChartCard title="Credit quality" method="credit" reading={`${pct(low.fund)} is in AA bonds, the lowest rating held, against ${pct(low.benchmark)} in the index. They pay more and carry more risk of default.`} legend={pair(data.benchmarkName)} table={comparedTable("Rating", debt.ratings)}>
      <CompareBars rows={debt.ratings} benchmarkName={data.benchmarkName} height={250} label="Weights by credit rating for the fund and its index" />
    </ChartCard>
  );
}

function DebtCards({ data, debt }: { data: PortfolioData; debt: DebtView }) {
  const longest = debt.maturity.reduce((a, b) => (b.fund > a.fund ? b : a));
  const d = debt.duration;
  const duration = useMemo(
    () => [
      { name: data.meta.name, series: { dates: d.dates, values: d.fund }, color: COLORS.fund, width: 2.5 },
      { name: data.benchmarkName, series: { dates: d.dates, values: d.benchmark }, color: COLORS.benchmark, dashed: true },
    ],
    [data, d],
  );
  const years = (v: number) => `${num(v, 1)} years`;
  const largest = debt.issuers[0];
  return (
    <>
      <ChartCard
        className={wide}
        title="Where the bonds sit on the yield curve" method="duration"
        reading="Each dot is a bond, sized by its weight. Height above the government line is the extra yield for lending to someone riskier."
        legend={[{ name: "Government bond curve", color: COLORS.benchmark, dashed: true }]}
        table={{ head: ["Bond", "Duration", "Yield", "Rating", "Weight"], rows: debt.curve.map((c) => [c.name, years(c.duration), two(c.yield), c.rating === "Sovereign" ? "Government" : c.rating, two(c.weight)]) }}
      >
        <YieldCurveChart points={debt.curve} curve={debt.governmentCurve} />
      </ChartCard>
      <ChartCard
        className="xl:row-span-2"
        title="Largest single borrowers" method="credit"
        reading={`If ${largest.name.replace(/ Bonds$/, "")} failed to pay, ${pct(largest.weight)} of the fund would be affected. Government bonds are left out.`}
        table={{ head: ["Borrower", "Type", "Fund", "Index"], rows: debt.issuers.map((h) => [h.name, h.sector, two(h.weight), two(h.benchmark)]) }}
      >
        <WeightList rows={debt.issuers} />
      </ChartCard>
      <ChartCard title="When rates move, how much is exposed" method="duration" reading={`The largest group has a duration of ${longest.name.toLowerCase()}. Longer bonds fall more when interest rates rise.`} legend={pair(data.benchmarkName)} table={comparedTable("Duration", debt.maturity)} note="Grouped by modified duration.">
        <CompareBars rows={debt.maturity} benchmarkName={data.benchmarkName} height={250} label="Weights by duration band for the fund and its index" />
      </ChartCard>
      <ChartCard
        title="Interest-rate risk over time" method="duration"
        reading={`Duration is ${years(d.now)}, against ${years(d.benchmarkNow)} for the index. A 1 point rise in rates would cut the value by about ${num(d.now, 1)}%.`}
        legend={duration}
        table={{ head: ["Month", "Fund", "Index"], rows: d.dates.map((x, i) => [monthYear(x), num(d.fund[i]), num(d.benchmark[i])]).reverse() }}
        note="Modified duration, cash counted as zero."
      >
        <LineChart lines={duration} format={years} axisFormat={(v) => num(v, 1)} height={300} label="Portfolio duration over time for the fund and its index" />
      </ChartCard>
    </>
  );
}

const TRENDS = {
  top10: { name: "Top-ten weight", title: "Weight of the ten largest holdings", text: "Rising means the result depends on fewer names." },
  turnover: { name: "Turnover", title: "How much the manager trades", text: "Share of the portfolio replaced over the previous 12 months. More trading means more hidden cost." },
  cash: { name: "Cash", title: "Money left uninvested", text: "Cash softens falls and holds back rises." },
} as const;

function Trends({ data }: { data: PortfolioData }) {
  const [id, setId] = useState<keyof typeof TRENDS>("top10");
  const t = TRENDS[id];
  // Turnover needs a year of trades before it means anything.
  const skip = id === "turnover" ? 12 : 0;
  const lines = useMemo(() => [{ name: t.name, series: { dates: data.trend.dates.slice(skip), values: data.trend[id].slice(skip) }, color: COLORS.fund }], [data, id, t, skip]);
  const v = lines[0].series.values;
  return (
    <ChartCard
      className={wide}
      title={t.title}
      reading={`${t.text} Now ${pct(v.at(-1)!)}, between ${pct(Math.min(...v))} and ${pct(Math.max(...v))} in the past.`}
      controls={<Segmented label="Trend" options={(Object.keys(TRENDS) as (keyof typeof TRENDS)[]).map((k) => ({ id: k, name: TRENDS[k].name }))} value={id} onChange={setId} />}
      table={{ head: ["Month", t.name], rows: lines[0].series.dates.map((d, i) => [monthYear(d), pct(v[i])]).reverse() }}
      note="Month-end figures."
    >
      <LineChart lines={lines} format={pct} height={280} label={`${t.title} by month`} />
    </ChartCard>
  );
}

