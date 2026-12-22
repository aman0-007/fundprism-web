import "server-only";
import { categoryById } from "@/config/universe";
import { indexOnOrBefore } from "@/lib/calculations/dates";
import { beta, histogram, horizonReturns, rollingRisk, skewness, tailLoss, worstFalls, type Bin, type Episode, type RollingRisk, type TailLoss } from "@/lib/calculations/market-risk";
import { median } from "@/lib/calculations/peers";
import { RISK_FREE_RATE, capture, drawdown, type Capture, type Drawdown } from "@/lib/calculations/risk";
import type { FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, getMarket, navSeries } from "../load";
import { benchmarkMonthly, endWeights, fundMonthly, trim, trimSeries } from "../monthly";

/** Falls and rate rises built into the sample market. */
const EVENTS = [
  { name: "2018 sell-off", from: "2018-08-31", to: "2018-10-26" },
  { name: "Early 2020 crash", from: "2020-02-19", to: "2020-04-17" },
  { name: "2022 slump", from: "2022-01-17", to: "2022-06-17" },
  { name: "2024–25 slide", from: "2024-09-30", to: "2025-03-04" },
];

/** Bond funds lose money when interest rates rise, not when shares fall. */
const DEBT_EVENTS = [
  { name: "Early 2020 crash", from: "2020-02-19", to: "2020-04-17" },
  { name: "2021–22 rate rise", from: "2021-09-30", to: "2022-06-17" },
  { name: "Early 2022, worst part", from: "2021-10-14", to: "2022-03-21" },
];

export interface StressRow {
  name: string;
  detail: string;
  fund: number | null;
  benchmark: number;
  median: number | null;
  modelled?: boolean;
}

export interface RiskData {
  meta: FundMeta;
  benchmarkName: string;
  drawdown: Drawdown;
  benchmarkDrawdown: Series;
  falls: Episode[];
  rolling: Record<"12" | "36", RollingRisk | null>;
  histogram: { bins: Bin[]; months: number; worst: number; best: number; skew: number };
  capture: Record<"36" | "all", Capture | null>;
  tail: Record<"day" | "month", { p95: TailLoss; p99: TailLoss; count: number }>;
  stress: StressRow[];
  stressNote: string;
}

const between = (s: Series, from: string, to: string): number | null => {
  const a = indexOnOrBefore(s.dates, from);
  return a < 0 ? null : s.values[indexOnOrBefore(s.dates, to)] / s.values[a] - 1;
};

export function riskData(id: string): RiskData {
  const { meta, months } = getFund(id);
  const market = getMarket();
  const nav = navSeries(id);
  const full = benchmarkSeries(meta.category);
  const benchmark: Series = { dates: nav.dates, values: full.values.slice(-nav.dates.length) };
  const f = fundMonthly(id);
  const b = benchmarkMonthly(meta.category, f.values.length);
  const debt = meta.assetClass === "debt";

  const roll = (window: number) => {
    const r = rollingRisk(f, b, window, RISK_FREE_RATE);
    if (!r) return null;
    return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === "dates" ? v : trim(v as number[])])) as unknown as RollingRisk;
  };
  const tail = (days: number) => {
    const r = horizonReturns(nav.values, days);
    return { p95: tailLoss(r, 0.95), p99: tailLoss(r, 0.99), count: r.length };
  };

  const peers = fundsIn(meta.category).map((p) => navSeries(p.id));
  const stress: StressRow[] = (debt ? DEBT_EVENTS : EVENTS).map((e) => {
    const values = peers.map((p) => between(p, e.from, e.to)).filter((v): v is number => v !== null);
    return { name: e.name, detail: `${e.from}|${e.to}`, fund: between(nav, e.from, e.to), benchmark: between(full, e.from, e.to)!, median: values.length ? median(values) : null };
  });

  let stressNote: string;
  const last = market.monthEnds.length - 1;
  if (debt) {
    const duration = (h: [number, number][]) => h.reduce((s, [i, w]) => s + w * market.securities[i].duration!, 0);
    const own = duration(endWeights(months[months.length - 1].holdings, last).holdings);
    const index = duration(endWeights(market.benchmarkWeights[meta.category][last], last).holdings);
    stress.push({ name: "If rates jumped 2 points", detail: "", fund: -own * 0.02, benchmark: -index * 0.02, median: null, modelled: true });
    stressNote = `The last row is an estimate, not history: duration of ${own.toFixed(1)} years × 2 points, before interest earned.`;
  } else {
    const window = Math.min(36, f.values.length);
    const sensitivity = beta(f.values.slice(-window), b.slice(-window));
    stress.push({ name: "2008-size crash", detail: "", fund: Math.max(-1, sensitivity * -0.55), benchmark: -0.55, median: null, modelled: true });
    stressNote = `The last row is an estimate, not history: a 55% index fall × the fund’s recent beta of ${sensitivity.toFixed(2)}.`;
  }

  const dd = drawdown(nav);
  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    drawdown: { ...dd, series: trimSeries(dd.series, 4) },
    benchmarkDrawdown: trimSeries(drawdown(benchmark).series, 4),
    falls: worstFalls(nav, 5),
    rolling: { "12": roll(12), "36": roll(36) },
    histogram: { bins: histogram(f.values, debt ? 0.0025 : 0.02), months: f.values.length, worst: Math.min(...f.values), best: Math.max(...f.values), skew: skewness(f.values) },
    capture: { "36": capture(nav, benchmark), all: capture(nav, benchmark, f.values.length) },
    tail: { day: tail(1), month: tail(21) },
    stress,
    stressNote,
  };
}
