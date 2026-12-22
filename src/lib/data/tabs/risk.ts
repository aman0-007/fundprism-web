import "server-only";
import { categoryById } from "@/config/universe";
import { indexOnOrBefore } from "@/lib/calculations/dates";
import { alpha, beta, histogram, horizonReturns, rollingRisk, skewness, tailLoss, trackingError, worstFalls, type Bin, type Episode, type RollingRisk, type TailLoss } from "@/lib/calculations/market-risk";
import { median } from "@/lib/calculations/peers";
import { RISK_FREE_RATE, capture, ratios, stdev, drawdown, type Capture, type Drawdown } from "@/lib/calculations/risk";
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
  /** Fund NAV on both dates, for past events. */
  navs?: [start: number, end: number];
  /** Each fund's return in the event. */
  peers: { id: string; name: string; value: number }[];
  /** Estimates only: beta or duration, of the fund and of its index. */
  sensitivity?: [fund: number, benchmark: number];
}

/** Latest risk measures of one fund, over the same months as its peers. */
export interface RiskMeasures {
  cagr: number;
  volatility: number;
  sharpe: number;
  alpha: number;
  beta: number;
  trackingError: number;
}
export interface RiskNow {
  months: number;
  from: string;
  to: string;
  funds: ({ id: string; name: string } & RiskMeasures)[];
  benchmark: { cagr: number; volatility: number; sharpe: number };
  /** Correlation of the fund's monthly returns with the index. */
  correlation: number;
}

export interface Tail {
  p95: TailLoss;
  p99: TailLoss;
  count: number;
  /** The worst stretches, worst first. */
  worst: { from: string; to: string; value: number }[];
  /** Returns at or below the 95% and 99% points. */
  beyond: { p95: number; p99: number };
}

export interface RiskData {
  meta: FundMeta;
  benchmarkName: string;
  drawdown: Drawdown;
  benchmarkDrawdown: Series;
  now: RiskNow | null;
  monthly: Series;
  falls: Episode[];
  rolling: Record<"12" | "36", RollingRisk | null>;
  histogram: { bins: Bin[]; months: number; worst: number; best: number; skew: number };
  capture: Record<"36" | "all", Capture | null>;
  tail: Record<"day" | "month", Tail>;
  stress: StressRow[];
  stressNote: string;
}

const between = (s: Series, from: string, to: string): number | null => {
  const a = indexOnOrBefore(s.dates, from);
  return a < 0 ? null : s.values[indexOnOrBefore(s.dates, to)] / s.values[a] - 1;
};

/** Uses 36 months, or 12 for a fund too young for that. */
function riskNow(id: string, own: Series, benchmark: number[]): RiskNow | null {
  const months = [36, 12].find((n) => own.values.length >= n);
  if (!months) return null;
  const b = benchmark.slice(-months);
  const index = ratios(b, RISK_FREE_RATE);
  const funds = fundsIn(getFund(id).meta.category).flatMap((p) => {
    const f = fundMonthly(p.id).values.slice(-months);
    if (f.length < months) return [];
    const r = ratios(f, RISK_FREE_RATE);
    return [{ id: p.id, name: p.name, cagr: r.cagr, volatility: r.volatility, sharpe: r.sharpe, alpha: alpha(f, b, RISK_FREE_RATE), beta: beta(f, b), trackingError: trackingError(f, b) }];
  });
  const f = own.values.slice(-months);
  const dates = own.dates.slice(-months);
  return { months, from: dates[0], to: dates[months - 1], funds, benchmark: { cagr: index.cagr, volatility: index.volatility, sharpe: index.sharpe }, correlation: (beta(f, b) * stdev(b)) / stdev(f) };
}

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
  const tail = (days: number): Tail => {
    const r = horizonReturns(nav.values, days);
    return { p95: tailLoss(r, 0.95), p99: tailLoss(r, 0.99), count: r.length,
      worst: r.map((value, i) => ({ from: nav.dates[i], to: nav.dates[i + days], value })).sort((a, b) => a.value - b.value).slice(0, 10),
      beyond: { p95: Math.max(1, Math.round(0.05 * r.length)), p99: Math.max(1, Math.round(0.01 * r.length)) },
    };
  };

  const peers = fundsIn(meta.category).map((p) => ({ id: p.id, name: p.name, nav: navSeries(p.id) }));
  const stress: StressRow[] = (debt ? DEBT_EVENTS : EVENTS).map((e) => {
    const all = peers.flatMap((p) => {
      const value = between(p.nav, e.from, e.to);
      return value === null ? [] : [{ id: p.id, name: p.name, value }];
    });
    const values = all.map((p) => p.value);
    const start = indexOnOrBefore(nav.dates, e.from);
    return { peers: all, navs: start < 0 ? undefined : [nav.values[start], nav.values[indexOnOrBefore(nav.dates, e.to)]], name: e.name, detail: `${e.from}|${e.to}`, fund: between(nav, e.from, e.to), benchmark: between(full, e.from, e.to)!, median: values.length ? median(values) : null };
  });

  let stressNote: string;
  const last = market.monthEnds.length - 1;
  if (debt) {
    const duration = (h: [number, number][]) => h.reduce((s, [i, w]) => s + w * market.securities[i].duration!, 0);
    const own = duration(endWeights(months[months.length - 1].holdings, last).holdings);
    const index = duration(endWeights(market.benchmarkWeights[meta.category][last], last).holdings);
    stress.push({ name: "If rates jumped 2 points", detail: "", fund: -own * 0.02, benchmark: -index * 0.02, median: null, modelled: true, peers: [], sensitivity: [own, index] });
    stressNote = `The last row is an estimate, not history: duration of ${own.toFixed(1)} years × 2 points, before interest earned.`;
  } else {
    const window = Math.min(36, f.values.length);
    const sensitivity = beta(f.values.slice(-window), b.slice(-window));
    stress.push({ name: "2008-size crash", detail: "", fund: Math.max(-1, sensitivity * -0.55), benchmark: -0.55, median: null, modelled: true, peers: [], sensitivity: [sensitivity, 1] });
    stressNote = `The last row is an estimate, not history: a 55% index fall × the fund’s recent beta of ${sensitivity.toFixed(2)}.`;
  }

  const dd = drawdown(nav);
  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    drawdown: { ...dd, series: trimSeries(dd.series, 4) },
    benchmarkDrawdown: trimSeries(drawdown(benchmark).series, 4),
    now: riskNow(id, f, b),
    monthly: trimSeries(f, 6),
    falls: worstFalls(nav, 5),
    rolling: { "12": roll(12), "36": roll(36) },
    histogram: { bins: histogram(f.values, debt ? 0.0025 : 0.02), months: f.values.length, worst: Math.min(...f.values), best: Math.max(...f.values), skew: skewness(f.values) },
    capture: { "36": capture(nav, benchmark), all: capture(nav, benchmark, f.values.length) },
    tail: { day: tail(1), month: tail(21) },
    stress,
    stressNote,
  };
}
