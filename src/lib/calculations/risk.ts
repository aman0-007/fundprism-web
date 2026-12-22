import type { Series } from "@/types";
import { daysBetween } from "./dates";
import { monthlyReturns } from "./returns";

export const RISK_FREE_RATE = 0.065;
export const RISK_MONTHS = 36;

export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

/** Sample standard deviation (n − 1). */
export function stdev(x: number[]): number {
  const m = mean(x);
  return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1));
}

/** Annualised standard deviation of the last `months` monthly returns. */
export function volatility(s: Series, months = RISK_MONTHS): number | null {
  const r = monthlyReturns(s).values;
  return r.length < months ? null : stdev(r.slice(-months)) * Math.sqrt(12);
}

/** (CAGR − risk-free rate) ÷ annualised volatility, both from the same full months. */
export function sharpe(s: Series, months = RISK_MONTHS, rf = RISK_FREE_RATE): number | null {
  const r = monthlyReturns(s).values;
  if (r.length < months) return null;
  const value = ratios(r.slice(-months), rf).sharpe;
  return Number.isFinite(value) ? value : null;
}

export interface RatioStats {
  /** Yearly return, compounded from the monthly returns. */
  cagr: number;
  volatility: number;
  /** Yearly size of the shortfalls below the risk-free rate. */
  downside: number;
  sharpe: number;
  /** null when no month fell short of the risk-free rate. */
  sortino: number | null;
}

/** Sharpe and Sortino ratios from a run of monthly returns. */
export function ratios(monthly: number[], rf = RISK_FREE_RATE): RatioStats {
  const cagr = monthly.reduce((g, r) => g * (1 + r), 1) ** (12 / monthly.length) - 1;
  const volatility = stdev(monthly) * Math.sqrt(12);
  const target = (1 + rf) ** (1 / 12) - 1;
  const downside = Math.sqrt(mean(monthly.map((r) => Math.min(0, r - target) ** 2)) * 12);
  return { cagr, volatility, downside, sharpe: (cagr - rf) / volatility, sortino: downside ? (cagr - rf) / downside : null };
}

export interface Drawdown {
  /** Fall from the highest value so far, as a negative fraction. */
  series: Series;
  max: number;
  peak: string;
  trough: string;
  /** null while the fund is still below its earlier peak. */
  recovered: string | null;
  daysToRecover: number | null;
  current: number;
}

export function drawdown(s: Series): Drawdown {
  let high = s.values[0];
  let highDate = s.dates[0];
  let max = 0;
  let peak = highDate;
  let peakValue = high;
  let trough = highDate;
  const values = s.values.map((v, i) => {
    if (v >= high) {
      high = v;
      highDate = s.dates[i];
    }
    const dd = v / high - 1;
    if (dd < max) {
      max = dd;
      peak = highDate;
      peakValue = high;
      trough = s.dates[i];
    }
    return dd;
  });
  const back = max < 0 ? s.dates.findIndex((d, i) => d > trough && s.values[i] >= peakValue) : -1;
  const recovered = back >= 0 ? s.dates[back] : null;
  return {
    series: { dates: s.dates, values },
    max,
    peak,
    trough,
    recovered,
    daysToRecover: recovered ? daysBetween(trough, recovered) : null,
    current: values[values.length - 1],
  };
}

export interface Capture {
  up: number;
  down: number;
  upMonths: number;
  downMonths: number;
  /** Yearly pace of the fund and the benchmark in those months. */
  pace: { up: [fund: number, benchmark: number]; down: [fund: number, benchmark: number] };
}

/** With fewer rising or falling months than this, the ratio is mostly chance. */
export const MIN_CAPTURE_MONTHS = 6;

/**
 * Annualised fund return in months the benchmark rose (or fell), as a share of
 * the benchmark's own annualised return in those months. 1 = moved with it.
 */
export function capture(fund: Series, benchmark: Series, months = RISK_MONTHS): Capture | null {
  const f = monthlyReturns(fund);
  const b = monthlyReturns(benchmark);
  const benchByDate = new Map(b.dates.map((d, i) => [d, b.values[i]]));
  const pairs = f.dates
    .map((d, i) => [f.values[i], benchByDate.get(d)] as const)
    .filter((p): p is readonly [number, number] => p[1] !== undefined)
    .slice(-months);
  if (pairs.length < months) return null;
  const up = pairs.filter((p) => p[1] > 0);
  const down = pairs.filter((p) => p[1] < 0);
  if (up.length < MIN_CAPTURE_MONTHS || down.length < MIN_CAPTURE_MONTHS) return null;
  const pace = (set: (readonly [number, number])[]): [number, number] => {
    const ann = (k: 0 | 1) => set.reduce((g, p) => g * (1 + p[k]), 1) ** (12 / set.length) - 1;
    return [ann(0), ann(1)];
  };
  const u = pace(up);
  const d = pace(down);
  return { up: u[0] / u[1], down: d[0] / d[1], upMonths: up.length, downMonths: down.length, pace: { up: u, down: d } };
}
