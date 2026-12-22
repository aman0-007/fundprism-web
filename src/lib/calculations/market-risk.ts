import type { Series } from "@/types";
import { daysBetween } from "./dates";
import { mean, stdev } from "./risk";

const compound = (r: number[]) => r.reduce((g, x) => g * (1 + x), 1);
const yearly = (r: number[]) => compound(r) ** (12 / r.length) - 1;

/** How much the fund moves for a 1% move in the benchmark. */
export function beta(fund: number[], benchmark: number[]): number {
  const mf = mean(fund);
  const mb = mean(benchmark);
  let cov = 0;
  let variance = 0;
  fund.forEach((f, i) => {
    cov += (f - mf) * (benchmark[i] - mb);
    variance += (benchmark[i] - mb) ** 2;
  });
  return cov / variance;
}

/** Yearly return beyond what the fund's beta would explain (Jensen's alpha). */
export function alpha(fund: number[], benchmark: number[], rf: number): number {
  return yearly(fund) - rf - beta(fund, benchmark) * (yearly(benchmark) - rf);
}

/** Yearly volatility of the monthly difference from the benchmark. */
export function trackingError(fund: number[], benchmark: number[]): number {
  return stdev(fund.map((f, i) => f - benchmark[i])) * Math.sqrt(12);
}

export interface RollingRisk {
  dates: string[];
  volatility: number[];
  benchmarkVolatility: number[];
  sharpe: number[];
  benchmarkSharpe: number[];
  alpha: number[];
  beta: number[];
  trackingError: number[];
}

/** Every measure over a moving window of `window` monthly returns. */
export function rollingRisk(fund: Series, benchmark: number[], window: number, rf: number): RollingRisk | null {
  if (fund.values.length <= window) return null;
  const out: RollingRisk = { dates: [], volatility: [], benchmarkVolatility: [], sharpe: [], benchmarkSharpe: [], alpha: [], beta: [], trackingError: [] };
  for (let end = window; end <= fund.values.length; end++) {
    const f = fund.values.slice(end - window, end);
    const b = benchmark.slice(end - window, end);
    const vf = stdev(f) * Math.sqrt(12);
    const vb = stdev(b) * Math.sqrt(12);
    out.dates.push(fund.dates[end - 1]);
    out.volatility.push(vf);
    out.benchmarkVolatility.push(vb);
    out.sharpe.push((yearly(f) - rf) / vf);
    out.benchmarkSharpe.push((yearly(b) - rf) / vb);
    out.alpha.push(alpha(f, b, rf));
    out.beta.push(beta(f, b));
    out.trackingError.push(trackingError(f, b));
  }
  return out;
}

export interface TailLoss {
  /** Loss that was exceeded only (1 − confidence) of the time. */
  var: number;
  /** Average loss on the occasions that were at least that bad. */
  cvar: number;
}

/** Historical VaR and CVaR. Losses are positive numbers. */
export function tailLoss(returns: number[], confidence: number): TailLoss {
  const sorted = [...returns].sort((a, b) => a - b);
  const count = Math.max(1, Math.round((1 - confidence) * sorted.length));
  return { var: -sorted[count - 1], cvar: -mean(sorted.slice(0, count)) };
}

/** Return over every stretch of `days` observations. */
export function horizonReturns(values: number[], days: number): number[] {
  return values.slice(days).map((v, i) => v / values[i] - 1);
}

export interface Episode {
  peak: string;
  trough: string;
  recovered: string | null;
  peakValue: number;
  troughValue: number;
  depth: number;
  daysDown: number;
  /** Days from the lowest point back to the old high; null while still below it. */
  daysUp: number | null;
}

/** The `count` deepest separate falls, deepest first. */
export function worstFalls(s: Series, count: number): Episode[] {
  const all: Episode[] = [];
  let peak = 0;
  let low = -1;
  const close = (end: number | null) => {
    if (low < 0) return;
    all.push({
      peak: s.dates[peak],
      trough: s.dates[low],
      recovered: end === null ? null : s.dates[end],
      peakValue: s.values[peak],
      troughValue: s.values[low],
      depth: s.values[low] / s.values[peak] - 1,
      daysDown: daysBetween(s.dates[peak], s.dates[low]),
      daysUp: end === null ? null : daysBetween(s.dates[low], s.dates[end]),
    });
    low = -1;
  };
  for (let i = 1; i < s.values.length; i++) {
    if (s.values[i] >= s.values[peak]) {
      close(i);
      peak = i;
    } else if (low < 0 || s.values[i] < s.values[low]) low = i;
  }
  close(null);
  return all.sort((a, b) => a.depth - b.depth).slice(0, count);
}

export interface Bin {
  from: number;
  to: number;
  count: number;
}

/** Counts returns in equal bins whose edges are whole multiples of `width`. */
export function histogram(values: number[], width: number): Bin[] {
  const slot = (v: number) => Math.floor(v / width + 1e-9);
  const lo = Math.min(...values.map(slot));
  const hi = Math.max(...values.map(slot));
  const bins = Array.from({ length: hi - lo + 1 }, (_, i) => ({ from: (lo + i) * width, to: (lo + i + 1) * width, count: 0 }));
  for (const v of values) bins[slot(v) - lo].count++;
  return bins;
}

/** Below zero: the bad months stretch further than the good ones. */
export function skewness(x: number[]): number {
  const m = mean(x);
  const n = x.length;
  const s = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / n);
  return x.reduce((a, b) => a + ((b - m) / s) ** 3, 0) / n;
}

export interface GapSplit {
  fund: number;
  index: number;
  riskFree: number;
  beta: number;
  /** Part of the gap that comes from holding more or less market risk than the index. */
  marketRisk: number;
  /** The rest: Jensen's alpha. */
  alpha: number;
}

/** Splits the yearly gap between a fund and its index in two. The parts add up exactly. */
export function splitGap(fund: number[], benchmark: number[], rf: number): GapSplit {
  const index = yearly(benchmark);
  const b = beta(fund, benchmark);
  return { fund: yearly(fund), index, riskFree: rf, beta: b, marketRisk: (b - 1) * (index - rf), alpha: alpha(fund, benchmark, rf) };
}
