"use client";

import { EvidenceButton } from "@/components/evidence/EvidenceProvider";
import { captureEvidence } from "@/lib/evidence/risk";
import { useMemo, type ReactNode } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { Riskometer } from "@/components/charts/Riskometer";
import { LineChart } from "@/components/charts/LineChart";
import { RISK_MEANING } from "@/config/riskometer";
import { COLORS } from "@/config/theme";
import { categoryById } from "@/config/universe";
import type { Capture, Drawdown } from "@/lib/calculations/risk";
import { captureReview, costReview, drawdownReview, riskometerReview } from "@/lib/reviews/overview";
import type { CategoryView } from "@/lib/data/views";
import { day, duration, given, monthYear, num, pct } from "@/lib/format";
import { NotShown, lateIndex, valueOn } from "./tabs/shared";
import type { FundData, FundMeta, Series } from "@/types";

/** Cards used by both the Overview and a detailed tab. */

/** The fund's level on the six-step riskometer. Nothing is shown when the level is not in the data. */
export function RiskometerCard({ meta, category }: { meta: FundMeta; category: CategoryView }) {
  if (!meta.riskometer) return null;
  return (
    <ChartCard
      title="Riskometer" method="riskometer"
      reading={`${meta.riskometer} risk. ${RISK_MEANING[meta.riskometer]}`}
      note="Funds that hold mainly shares normally sit at the top level."
      review={() => riskometerReview(meta, category, categoryById(meta.category).name)}
    >
      <Riskometer level={meta.riskometer} />
    </ChartCard>
  );
}

const percent0 = (v: number) => pct(v, 0);

interface DrawdownProps {
  meta: FundMeta;
  benchmarkName: string;
  drawdown: Drawdown;
  benchmark: Series;
  className?: string;
}

/** Fall from the highest value so far, with the deepest stretch shaded. */
export function DrawdownCard({ meta, benchmarkName, drawdown: d, benchmark: b, className }: DrawdownProps) {
  const lines = useMemo(
    () => [
      { name: meta.name, series: d.series, color: COLORS.fund, area: true },
      { name: benchmarkName, series: b, color: COLORS.benchmark, dashed: true, width: 1.5 },
    ],
    [benchmarkName, d, b, meta],
  );
  const highlight = useMemo(() => ({ from: d.peak, to: d.recovered ?? d.series.dates.at(-1)! }), [d]);
  const last = d.series.dates.length - 1;
  const onIndex = valueOn(b);
  return (
    <ChartCard
      className={className}
      title="Falls from the highest point" method="drawdown"
      reading={
        d.recovered
          ? `The deepest fall was ${pct(Math.abs(d.max))}, reached on ${day(d.trough)}. It took ${duration(d.daysToRecover!)} to climb back.`
          : `The deepest fall was ${pct(Math.abs(d.max))}, reached on ${day(d.trough)}. The fund has not climbed back yet.`
      }
      legend={lines}
      table={{
        head: ["Date", "Fund", "Index"],
        rows: d.series.dates.map((x, i) => [day(x), pct(d.series.values[i]), given(onIndex(x), pct, "")]).filter((_, i) => (last - i) % 21 === 0).reverse(),
      }}
      review={() => drawdownReview(d, b, benchmarkName)}
      note={`The shaded stretch is the deepest fall and its recovery.${lateIndex(benchmarkName, b, d.series.dates[0])}`}
    >
      <LineChart lines={lines} format={pct} axisFormat={percent0} max={0} highlight={highlight} label={`Fall from previous peak over time for ${meta.name} and its index`} />
    </ChartCard>
  );
}

interface CaptureProps {
  /** The fund's name. */
  name: string;
  capture: Capture | null;
  /** Peers to compare with. They are measured over three years only. */
  peers?: { view: CategoryView; id: string };
  /** True when the fund is too young, false when the index barely fell. */
  tooNew: boolean;
  months?: number;
  controls?: ReactNode;
  className?: string;
}

/** How much of the index's rising and falling months the fund took part in. */
export function CaptureCard({ name, capture: c, peers, tooNew, months = 36, controls, className }: CaptureProps) {
  if (!c) {
    return (
      <ChartCard className={className} controls={controls} title="Share of market rises and falls" method="capture" reading="How much of the index’s good and bad months the fund took part in.">
        <p className="border-y border-line py-8">
          {tooNew
            ? "Not shown for this period: the fund and its index need three years of history in common."
            : `Not shown: the index had fewer than six falling months in these ${months} months, so the ratio would mostly be chance.`}
        </p>
      </ChartCard>
    );
  }
  const bars = [
    { name: "When the index rose", side: "up" as const, value: c.up, color: COLORS.fund, months: c.upMonths, good: "Higher is better" },
    { name: "When the index fell", side: "down" as const, value: c.down, color: COLORS.below, months: c.downMonths, good: "Lower is better" },
  ];
  const top = Math.max(1.25, c.up, c.down);
  return (
    <ChartCard
      className={className}
      controls={controls}
      title="Share of market rises and falls" method="capture"
      reading={
        c.up > c.down
          ? "The fund took more of the rises than of the falls, which is the pattern to look for."
          : "The fund took more of the falls than of the rises."
      }
      table={{ head: ["Months", "Share captured", "Number of months"], rows: bars.map((b) => [b.name, pct(b.value), b.months]) }}
      review={() => captureReview(c, months, peers)}
      note={`Last ${months} months. Select a figure to see where it came from.`}
    >
      <div className="space-y-7 py-5">
        {bars.map((b) => (
          <div key={b.name}>
            <p className="flex justify-between gap-4 text-sm">
              <span><span className="font-semibold">{b.name}</span> <span className="text-muted">({b.months} months). {b.good}.</span></span>
              <span className="text-lg leading-none font-semibold"><EvidenceButton evidence={() => captureEvidence(name, c, b.side, months)}>{pct(b.value, 0)}</EvidenceButton></span>
            </p>
            <div className="relative mt-2 h-6 rounded-[4px] bg-mist">
              <div className="h-full rounded-[4px]" style={{ width: `${(b.value / top) * 100}%`, background: b.color }} />
              <div className="absolute -inset-y-1.5 border-l-2 border-dashed border-ink" style={{ left: `${100 / top}%` }} />
            </div>
          </div>
        ))}
        <p className="text-sm text-muted">The dashed line marks 100%: moving exactly with the index.</p>
      </div>
    </ChartCard>
  );
}

const cost = (v: number) => `${num(v)}%`;

interface CostProps {
  meta: FundMeta;
  ter: FundData["ter"];
  category: CategoryView;
  className?: string;
}

/** Months since December 2023, when daily expense ratios became available. */
export function CostCard({ meta, ter, category, className }: CostProps) {
  const middle = ter.median.at(-1);
  if (!ter.dates.length || meta.ter === null || !given(middle, String, "")) {
    return (
      <ChartCard className={className} title="Yearly cost (expense ratio)" method="cost" reading="What the fund charges each year.">
        <NotShown>No expense ratio is available for this fund.</NotShown>
      </ChartCard>
    );
  }
  return <CostChart meta={meta} ter={ter} category={category} now={meta.ter} middle={middle!} className={className} />;
}

function CostChart({ meta, ter, category, now, middle, className }: CostProps & { now: number; middle: number }) {
  const lines = useMemo(
    () => [
      { name: meta.name, series: { dates: ter.dates, values: ter.fund }, color: COLORS.fund, width: 2.5 },
      { name: "Category median", series: { dates: ter.dates.filter((_, i) => ter.median[i] !== null), values: ter.median.filter((v) => v !== null) }, color: COLORS.median },
    ],
    [meta, ter],
  );
  const gap = now - middle;
  const text = Math.abs(gap) < 0.005 ? "in line with" : `${num(Math.abs(gap))} points ${gap > 0 ? "more" : "less"} than`;
  return (
    <ChartCard
      className={className}
      title="Yearly cost (expense ratio)" method="cost"
      reading={`The fund charges ${text} the category median. The cost is already taken out of every return shown here.`}
      legend={lines}
      table={{
        head: ["Month", "Fund", "Category median"],
        rows: ter.dates.map((d, i) => [monthYear(d), cost(ter.fund[i]), given(ter.median[i], cost, "")]).reverse(),
      }}
      review={() => costReview(meta, ter, category)}
      note="Direct plan. SEBI changed what this figure includes from April 2026, so later months are not directly comparable with earlier ones."
    >
      <LineChart lines={lines} format={cost} step height={280} label={`Expense ratio of ${meta.name} and its category median by month`} />
    </ChartCard>
  );
}
