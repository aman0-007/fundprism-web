import "server-only";
import { categoryById } from "@/config/universe";
import { indexOnOrBefore } from "@/lib/calculations/dates";
import { alpha, beta, histogram, horizonReturns, rollingRisk, skewness, tailLoss, trackingError, worstFalls, type Bin, type Episode, type RollingRisk, type TailLoss } from "@/lib/calculations/market-risk";
import { median } from "@/lib/calculations/peers";
import { RISK_FREE_RATE, capture, ratios, stdev, drawdown, type Capture, type Drawdown } from "@/lib/calculations/risk";
import type { FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, getMarket, navSeries } from "../load";
import { from, fundMonthly, pairedMonthly, trim, trimSeries } from "../monthly";
import { lightFall } from "../overview";

export interface StressRow {
  name: string;
  detail: string;
  fund: number | null;
  /** null when the index began after the event. */
  benchmark: number | null;
  median: number | null;
  modelled?: boolean;
  /** Fund NAV on both dates, for past events. */
  navs?: [start: number, end: number];
  /** Each fund's return in the event. */
  peers: { id: string; name: string; value: number }[];
  /** Estimates only: beta of the fund and of its index. */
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
  /** Months that the fund and its index have in common. */
  paired: number;
  stress: StressRow[];
}

const between = (s: Series, start: string, to: string): number | null => {
  const a = indexOnOrBefore(s.dates, start);
  return a < 0 ? null : s.values[indexOnOrBefore(s.dates, to)] / s.values[a] - 1;
};

/** Uses 36 months, or 12 when the fund or its index is too young for that. */
function riskNow(id: string): RiskNow | null {
  const own = pairedMonthly(id);
  const months = [36, 12].find((n) => own.dates.length >= n);
  if (!months) return null;
  const f = own.fund.slice(-months);
  const b = own.index.slice(-months);
  const dates = own.dates.slice(-months);
  const index = ratios(b, RISK_FREE_RATE);
  const funds = fundsIn(getFund(id).meta.category).flatMap((p) => {
    const x = pairedMonthly(p.id).fund.slice(-months);
    if (x.length < months) return [];
    const r = ratios(x, RISK_FREE_RATE);
    return [{ id: p.id, name: p.name, cagr: r.cagr, volatility: r.volatility, sharpe: r.sharpe, alpha: alpha(x, b, RISK_FREE_RATE), beta: beta(x, b), trackingError: trackingError(x, b) }];
  });
  return { months, from: dates[0], to: dates[months - 1], funds, benchmark: { cagr: index.cagr, volatility: index.volatility, sharpe: index.sharpe }, correlation: (beta(f, b) * stdev(b)) / stdev(f) };
}

/** The crash used for the estimate: about what Indian shares lost in 2008. */
const SHOCK = -0.55;

function stressRows(id: string): StressRow[] {
  const { meta } = getFund(id);
  const nav = navSeries(id);
  const index = benchmarkSeries(meta.category);
  const peers = fundsIn(meta.category).map((p) => ({ id: p.id, name: p.name, nav: navSeries(p.id) }));
  const rows: StressRow[] = getMarket().events.map((e) => {
    const all = peers.flatMap((p) => {
      const value = between(p.nav, e.from, e.to);
      return value === null ? [] : [{ id: p.id, name: p.name, value }];
    });
    const start = indexOnOrBefore(nav.dates, e.from);
    return {
      name: e.name, detail: `${e.from}|${e.to}`, peers: all, fund: between(nav, e.from, e.to), benchmark: between(index, e.from, e.to),
      median: all.length ? median(all.map((p) => p.value)) : null,
      navs: start < 0 ? undefined : [nav.values[start], nav.values[indexOnOrBefore(nav.dates, e.to)]],
    };
  });
  const { fund, index: b } = pairedMonthly(id);
  if (fund.length >= 12) {
    const own = beta(fund.slice(-36), b.slice(-36));
    rows.push({ name: "If the index fell 55%", detail: "", fund: Math.max(-1, own * SHOCK), benchmark: SHOCK, median: null, modelled: true, peers: [], sensitivity: [own, 1] });
  }
  return rows;
}

export function riskData(id: string): RiskData {
  const { meta } = getFund(id);
  const nav = navSeries(id);
  const benchmark = from(benchmarkSeries(meta.category), nav.dates[0]);
  const f = fundMonthly(id);
  const both = pairedMonthly(id);

  const roll = (window: number) => {
    const r = rollingRisk({ dates: both.dates, values: both.fund }, both.index, window, RISK_FREE_RATE);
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

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    drawdown: lightFall(drawdown(nav)),
    benchmarkDrawdown: trimSeries(drawdown(benchmark).series, 4),
    now: riskNow(id),
    monthly: trimSeries(f, 6),
    falls: worstFalls(nav, 5),
    rolling: { "12": roll(12), "36": roll(36) },
    histogram: { bins: histogram(f.values, 0.02), months: f.values.length, worst: Math.min(...f.values), best: Math.max(...f.values), skew: skewness(f.values) },
    capture: { "36": capture(nav, benchmark), all: both.dates.length > 36 ? capture(nav, benchmark, both.dates.length) : null },
    paired: both.dates.length,
    tail: { day: tail(1), month: tail(21) },
    stress: stressRows(id),
  };
}
