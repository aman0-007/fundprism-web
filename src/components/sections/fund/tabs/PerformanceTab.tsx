"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { MedianChart } from "@/components/charts/MedianChart";
import { MonthHeatmap } from "@/components/charts/MonthHeatmap";
import { useEvidence } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import { movingAverage, sip } from "@/lib/calculations/performance";
import { median } from "@/lib/calculations/peers";
import { returnEvidence, type Evidence } from "@/lib/evidence";
import { PERIODS, growthOf, lastMonths, rollingReturns } from "@/lib/calculations/returns";
import type { PerformanceData } from "@/lib/data/tabs/performance";
import { MONTHS, day, monthYear, num, pct, points, rupees } from "@/lib/format";
import { TabGrid, whole, wide } from "./shared";

const RANGES = [
  { id: "12", name: "1Y", months: 12 },
  { id: "36", name: "3Y", months: 36 },
  { id: "60", name: "5Y", months: 60 },
  { id: "120", name: "10Y", months: 120 },
] as const;
type Range = (typeof RANGES)[number]["id"];

/** Period choices, with the ones longer than the fund's life switched off. */
function useRange(data: PerformanceData, preferred: Range) {
  const age = data.nav.dates.length / 21;
  const options = RANGES.map((r) => ({ ...r, disabled: r.months > age + 3 }));
  const longest = [...options].reverse().find((o) => !o.disabled)!.id;
  const [range, setRange] = useState<Range>(options.find((o) => o.id === preferred)!.disabled ? longest : preferred);
  return { range, months: Number(range), control: <Segmented label="Period" options={options} value={range} onChange={setRange} /> };
}

export function PerformanceTab({ data }: { data: PerformanceData }) {
  return (
    <TabGrid>
      <Growth data={data} />
      <AgainstMedian data={data} />
      <Trailing data={data} />
      <Years data={data} />
      <Sip data={data} />
      <MonthTable data={data} />
      <ExcessTable data={data} />
      <MovingAverages data={data} />
    </TabGrid>
  );
}

function Growth({ data }: { data: PerformanceData }) {
  const { months, control } = useRange(data, "60");
  const lines = useMemo(() => {
    const benchmark = { dates: data.nav.dates, values: data.benchmark };
    return [
      { name: data.meta.name, series: growthOf(lastMonths(data.nav, months)), color: COLORS.fund, width: 2.5 },
      { name: data.benchmarkName, series: growthOf(lastMonths(benchmark, months)), color: COLORS.benchmark, dashed: true },
    ];
  }, [data, months]);
  const [f, b] = lines.map((l) => l.series.values.at(-1)!);
  const last = lines[0].series.dates.length - 1;
  return (
    <ChartCard
      className={wide}
      title="Growth of ₹10,000 against the index" method="return"
      reading={`₹10,000 became ${rupees(f)} in the fund and ${rupees(b)} in its index, a gap of ${rupees(Math.abs(f - b))}.`}
      controls={control}
      legend={lines}
      table={{
        head: ["Date", "Fund", "Index"],
        rows: lines[0].series.dates.map((d, i) => [day(d), rupees(lines[0].series.values[i]), rupees(lines[1].series.values[i])]).filter((_, i) => (last - i) % 21 === 0).reverse(),
      }}
      note="After the fund’s costs, before tax. An index has no costs."
    >
      <LineChart lines={lines} format={rupees} height={360} label={`Growth of ₹10,000 in ${data.meta.name} and its index`} />
    </ChartCard>
  );
}

function Trailing({ data }: { data: PerformanceData }) {
  const show = useEvidence();
  const rows = data.trailing;
  const counted = rows.filter((r) => r.fund !== null);
  const ahead = counted.filter((r) => r.fund! > r.median).length;
  return (
    <ChartCard
      className={wide}
      title="Returns up to today" method="return"
      reading={`Ahead of the category median in ${ahead} of ${counted.length} periods. Periods over one year are yearly averages. Select a bar to see where it came from.`}
      legend={[{ name: data.meta.name, color: COLORS.fund }, { name: "Category median", color: COLORS.median }, { name: data.benchmarkName, color: COLORS.benchmark }]}
      table={{
        head: ["Period", "Fund", "Category median", "Index", "Fund minus median"],
        rows: rows.map((r) => [r.period, r.fund === null ? "Too new" : pct(r.fund, 2), pct(r.median, 2), pct(r.benchmark, 2), r.fund === null ? "Too new" : points(r.fund - r.median, 2)]),
      }}
      note={counted.length < rows.length ? "Periods without a blue bar are longer than the fund’s life." : undefined}
    >
      <BarChart
        categories={rows.map((r) => r.period)}
        series={[
          { name: "Fund", values: rows.map((r) => r.fund), color: COLORS.fund },
          { name: "Category median", values: rows.map((r) => r.median), color: COLORS.median },
          { name: "Index", values: rows.map((r) => r.benchmark), color: COLORS.benchmark },
        ]}
        format={pct}
        axisFormat={whole}
        onSelect={(i) => show(returnEvidence(data.peers, data.meta.id, PERIODS[i].id))}
        label="Returns to date over nine periods for the fund, category median and index"
      />
    </ChartCard>
  );
}

function Years({ data }: { data: PerformanceData }) {
  const { years } = data;
  const beat = years.filter((y) => y.fund > y.benchmark).length;
  const name = (y: PerformanceData["years"][number]) => (y.partial ? `${y.year} so far` : String(y.year));
  return (
    <ChartCard
      className={wide}
      title="Return in each calendar year" method="calendar"
      reading={`Beat its index in ${beat} of ${years.length} years. Averages hide this: check whether the good result came from one year.`}
      legend={[{ name: data.meta.name, color: COLORS.fund }, { name: "Category median", color: COLORS.median }, { name: data.benchmarkName, color: COLORS.benchmark }]}
      table={{ head: ["Year", "Fund", "Category median", "Index"], rows: years.map((y) => [name(y), pct(y.fund), pct(y.median), pct(y.benchmark)]).reverse() }}
      note="Only years the fund was running from the start."
    >
      <BarChart
        categories={years.map((y) => String(y.year))}
        heading={(i) => name(years[i])}
        series={[
          { name: "Fund", values: years.map((y) => y.fund), color: COLORS.fund },
          { name: "Category median", values: years.map((y) => y.median), color: COLORS.median },
          { name: "Index", values: years.map((y) => y.benchmark), color: COLORS.benchmark },
        ]}
        format={pct}
        axisFormat={whole}
        label="Calendar-year returns for the fund, category median and index"
      />
    </ChartCard>
  );
}

const MONTHLY = 10_000;

function Sip({ data }: { data: PerformanceData }) {
  const { months, control } = useRange(data, "60");
  const { own, index, lines } = useMemo(() => {
    const own = sip(data.nav, months, MONTHLY)!;
    const index = sip({ dates: data.nav.dates, values: data.benchmark }, months, MONTHLY)!;
    return {
      own,
      index,
      lines: [
        { name: "Value of the SIP", series: { dates: own.path.dates, values: own.path.value }, color: COLORS.fund, width: 2.5 },
        { name: "Same SIP in the index", series: { dates: index.path.dates, values: index.path.value }, color: COLORS.benchmark, dashed: true },
        { name: "Money paid in", series: { dates: own.path.dates, values: own.path.invested }, color: COLORS.median },
      ],
    };
  }, [data, months]);
  return (
    <ChartCard
      className={wide}
      title="A ₹10,000 monthly SIP" method="sip"
      reading={`${rupees(own.invested)} paid in over ${months / 12} year${months === 12 ? "" : "s"} is now worth ${rupees(own.value)}. That is ${pct(own.xirr!)} a year (XIRR), against ${pct(index.xirr!)} in the index.`}
      controls={control}
      legend={lines}
      table={{
        head: ["Month", "Paid in", "Value", "Index value"],
        rows: own.path.dates.map((d, i) => [monthYear(d), rupees(own.path.invested[i]), rupees(own.path.value[i]), rupees(index.path.value[i])]).reverse(),
      }}
      note="One payment at each month-end. Before tax."
    >
      <LineChart lines={lines} format={rupees} height={320} label="Value of a monthly SIP against the money paid in" />
    </ChartCard>
  );
}

/** Explains one month of the fund, against its index and the fund's other months. */
function monthEvidence(data: PerformanceData, year: number, month: number, excess: boolean): Evidence {
  const pick = (rows: PerformanceData["monthly"]) => rows.find((r) => r.year === year)!.months[month]!;
  const value = pick(data.monthly);
  const gap = pick(data.excess);
  const { dates, values } = data.nav;
  const end = dates.findLastIndex((d) => d.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`));
  const start = dates.findLastIndex((d) => d < `${year}-${String(month + 1).padStart(2, "0")}-01`);
  const rows = excess ? data.excess : data.monthly;
  const all = rows.flatMap((r) => r.months.flatMap((v, m) => (v === null ? [] : [{ name: `${MONTHS[m]} ${r.year}`, value: v, own: r.year === year && m === month }])));
  const own = excess ? gap : value;
  const rank = 1 + all.filter((a) => a.value > own).length;
  const format = excess ? (v: number) => points(v, 2) : (v: number) => pct(v, 2);
  return {
    measure: `${excess ? "Gap to the index" : "Return"} in ${MONTHS[month]} ${year}`, title: data.meta.name, value: format(own),
    strip: { heading: "Against the fund’s other months", points: all, format, note: `Each dot is one month. This was number ${rank} of ${all.length}, best first.` },
    working: [
      { formula: "Return = end NAV ÷ start NAV − 1", filled: `${num(values[end], 3)} ÷ ${num(values[start], 3)} − 1 = ${pct(value, 2)}` },
      { formula: "Gap = fund return − index return", filled: `${pct(value, 2)} − ${pct(value - gap, 2)} = ${points(gap, 2)}` },
    ],
    facts: [["Fund", pct(value, 2)], [data.benchmarkName, pct(value - gap, 2)], ["Start NAV", `₹${num(values[start], 3)} on ${day(dates[start])}`], ["End NAV", `₹${num(values[end], 3)} on ${day(dates[end])}`]],
    method: excess ? "excess" : "return",
  };
}

const heatTable = (rows: PerformanceData["monthly"], total: string) => ({
  head: ["Year", ...MONTHS, total],
  rows: rows.map((r) => [String(r.year), ...r.months.map((m) => (m === null ? "" : num(m * 100, 2))), r.total === null ? "" : num(r.total * 100, 2)]),
});

function MonthTable({ data }: { data: PerformanceData }) {
  const show = useEvidence();
  const debt = data.meta.assetClass === "debt";
  return (
    <ChartCard
      className={wide}
      title="Return in every month, %" method="return"
      reading={`${pct(data.losing, 0)} of months ended lower than they began. Blue months rose, orange months fell, and stronger colour means a bigger move. Select a month to see where it came from.`}
      table={heatTable(data.monthly, "Year total")}
      note="Year totals compound the months shown."
    >
      <MonthHeatmap rows={data.monthly} limit={debt ? 0.015 : 0.1} dp={debt ? 2 : 1} totalName="Total" onSelect={(y, m) => show(monthEvidence(data, y, m, false))} />
    </ChartCard>
  );
}

function ExcessTable({ data }: { data: PerformanceData }) {
  const show = useEvidence();
  const debt = data.meta.assetClass === "debt";
  return (
    <ChartCard
      className={wide}
      title="Months the manager added or lost value, %" method="excess"
      reading={`Fund return minus index return. The fund trailed its index in ${pct(data.beaten, 0)} of months. Select a month for the detail.`}
      table={heatTable(data.excess, "Year gap")}
      note="The year gap compares compounded returns, so it is not the sum of the months."
    >
      <MonthHeatmap rows={data.excess} limit={debt ? 0.003 : 0.025} dp={debt ? 2 : 1} totalName="Gap" onSelect={(y, m) => show(monthEvidence(data, y, m, true))} />
    </ChartCard>
  );
}

type Measure = "nav" | "12" | "36";

function AgainstMedian({ data }: { data: PerformanceData }) {
  const { months, control } = useRange(data, "120");
  const [measure, setMeasure] = useState<Measure>("nav");
  const all = useMemo(() => ({ "12": rollingReturns(data.nav, 12, 5), "36": rollingReturns(data.nav, 36, 5) }), [data]);
  const series = useMemo(() => lastMonths(measure === "nav" ? data.nav : all[measure], months), [data, all, measure, months]);
  const middle = useMemo(() => median(series.values), [series]);
  const isNav = measure === "nav";
  const format = isNav ? nav : pct;
  const now = series.values.at(-1)!;
  const above = series.values.filter((v) => v > middle).length;
  // Length of the current unbroken run on one side, counted back from today.
  const side = now >= middle;
  let start = series.values.length - 1;
  while (start > 0 && series.values[start - 1] >= middle === side) start--;
  const name = isNav ? "NAV" : `${measure === "12" ? "1Y" : "3Y"} return`;
  const gap = isNav ? pct(Math.abs(now / middle - 1)) : `${num(Math.abs(now - middle) * 100, 1)} points`;
  const last = series.dates.length - 1;
  return (
    <ChartCard
      className={wide}
      title="Above or below its own median" method="median"
      reading={`The ${name} is ${format(now)}, ${gap} ${side ? "above" : "below"} its median of ${format(middle)}. It has been ${side ? "above" : "below"} since ${day(series.dates[start])}.${isNav ? " A growing fund is usually red early and blue later; switch to returns to see good and bad spells." : ""}`}
      controls={
        <div className="flex max-w-full flex-wrap gap-2">
          <Segmented
            label="Measure"
            options={[{ id: "nav", name: "NAV" }, { id: "12", name: "1Y return", disabled: all["12"].values.length < 10 }, { id: "36", name: "3Y return", disabled: all["36"].values.length < 10 }]}
            value={measure}
            onChange={setMeasure}
          />
          {control}
        </div>
      }
      legend={[{ name: "Above the median", color: COLORS.fund }, { name: "Below the median", color: COLORS.below }, { name: "Median", color: COLORS.ink, dashed: true }]}
      table={{
        head: ["Date", name, "Against the median"],
        rows: series.dates.map((d, i) => [day(d), format(series.values[i]), series.values[i] >= middle ? "Above" : "Below"]).filter((_, i) => (last - i) % (isNav ? 21 : 4) === 0).reverse(),
      }}
      note={`Above the median on ${above} of ${series.values.length} ${isNav ? "days" : "weekly readings"}.`}
    >
      <MedianChart name={name} series={series} median={middle} format={format} axisFormat={isNav ? (v) => `₹${v}` : pct} label={`${name} of ${data.meta.name} over time, blue above its median and red below`} />
    </ChartCard>
  );
}

const nav = (v: number) => `₹${num(v)}`;

function MovingAverages({ data }: { data: PerformanceData }) {
  const { months, control } = useRange(data, "36");
  const lines = useMemo(() => {
    const own = lastMonths(data.nav, months);
    const from = own.dates[0];
    const clip = (n: number) => {
      const s = movingAverage(data.nav, n);
      const i = Math.max(0, s.dates.findIndex((d) => d >= from));
      return { dates: s.dates.slice(i), values: s.values.slice(i) };
    };
    return [
      { name: "NAV", series: own, color: COLORS.fund },
      { name: "50-day average", series: clip(50), color: COLORS.green },
      { name: "200-day average", series: clip(200), color: COLORS.median },
    ];
  }, [data, months]);
  const [now, short, long] = lines.map((l) => l.series.values.at(-1)!);
  const side = (avg: number) => `${pct(Math.abs(now / avg - 1))} ${now >= avg ? "above" : "below"}`;
  return (
    <ChartCard
      className={wide}
      title="NAV against its own averages" method="average"
      reading={`The NAV is ${side(short)} its 50-day average and ${side(long)} its 200-day average. This shows momentum, not whether the fund is good or cheap.`}
      controls={control}
      legend={lines}
      table={{
        head: ["Measure", "Value"],
        rows: [["NAV", nav(now)], ["50-day average", nav(short)], ["200-day average", nav(long)]],
      }}
    >
      <LineChart lines={lines} format={nav} axisFormat={(v) => `₹${v}`} label="NAV with 50-day and 200-day moving averages" />
    </ChartCard>
  );
}

