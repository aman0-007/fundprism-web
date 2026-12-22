import type { Series } from "@/types";
import { daysBetween, isMonthOpen, monthEndIndexes } from "./dates";

/** Average of the last `n` observations; dates before a full window are left out. */
export function movingAverage(s: Series, n: number): Series {
  const values: number[] = [];
  let sum = 0;
  for (let i = 0; i < s.values.length; i++) {
    sum += s.values[i];
    if (i >= n) sum -= s.values[i - n];
    if (i >= n - 1) values.push(sum / n);
  }
  return { dates: s.dates.slice(n - 1), values };
}

export interface YearReturn {
  year: number;
  value: number;
  /** True for the current year when it has not finished. */
  partial: boolean;
  from: string;
  to: string;
  startValue: number;
  endValue: number;
}

/** Return of every calendar year the series covers from its first day. */
export function calendarYears(s: Series): YearReturn[] {
  const ends = monthEndIndexes(s.dates).filter(
    (i) => s.dates[i].slice(5, 7) === "12" || i === s.dates.length - 1,
  );
  return ends.slice(1).map((end, k) => ({
    year: Number(s.dates[end].slice(0, 4)),
    value: s.values[end] / s.values[ends[k]] - 1,
    partial: s.dates[end].slice(5, 7) !== "12" || (end === s.dates.length - 1 && isMonthOpen(s.dates[end])),
    from: s.dates[ends[k]],
    to: s.dates[end],
    startValue: s.values[ends[k]],
    endValue: s.values[end],
  }));
}

export interface CashFlow {
  date: string;
  amount: number;
}

/** Yearly rate at which the flows are worth zero. Money paid in is negative. */
export function xirr(flows: CashFlow[]): number | null {
  const start = flows[0].date;
  const worth = (rate: number) =>
    flows.reduce((sum, f) => sum + f.amount / (1 + rate) ** (daysBetween(start, f.date) / 365), 0);
  let lo = -0.99;
  let hi = 10;
  if (worth(lo) * worth(hi) > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (worth(lo) * worth(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface SipResult {
  invested: number;
  value: number;
  xirr: number | null;
  /** Value and total paid in at each month-end. */
  path: { dates: string[]; value: number[]; invested: number[] };
}

/**
 * Pays `amount` at each of the last `months` month-ends before the final date.
 * `stepUp` raises the payment once a year, so 0.1 means 10% more every 12 months.
 */
export function sip(s: Series, months: number, amount: number, stepUp = 0): SipResult | null {
  const ends = monthEndIndexes(s.dates).slice(-(months + 1));
  if (ends.length < months + 1) return null;
  const flows: CashFlow[] = [];
  const path: SipResult["path"] = { dates: [], value: [], invested: [] };
  let units = 0;
  let invested = 0;
  ends.forEach((i, k) => {
    if (k < months) {
      const payment = amount * (1 + stepUp) ** Math.floor(k / 12);
      units += payment / s.values[i];
      invested += payment;
      flows.push({ date: s.dates[i], amount: -payment });
    }
    path.dates.push(s.dates[i]);
    path.value.push(units * s.values[i]);
    path.invested.push(invested);
  });
  const value = units * s.values[ends[months]];
  return {
    invested,
    value,
    xirr: xirr([...flows, { date: s.dates[ends[months]], amount: value }]),
    path,
  };
}
