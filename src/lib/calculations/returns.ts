import type { Series } from "@/types";
import { addMonths, fullMonthIndexes, indexOnOrBefore } from "./dates";

export const PERIODS = [
  { id: "1M", months: 1 },
  { id: "3M", months: 3 },
  { id: "6M", months: 6 },
  { id: "1Y", months: 12 },
  { id: "2Y", months: 24 },
  { id: "3Y", months: 36 },
  { id: "5Y", months: 60 },
  { id: "7Y", months: 84 },
  { id: "10Y", months: 120 },
] as const;

export type PeriodId = (typeof PERIODS)[number]["id"];

/** Absolute up to 12 months, annualised (CAGR) beyond that. */
export function annualise(growth: number, months: number): number {
  return months <= 12 ? growth - 1 : growth ** (12 / months) - 1;
}

export interface PeriodReturn {
  value: number;
  from: string;
  to: string;
  startValue: number;
  endValue: number;
}

/** Return for a period ending at `endIndex`; null when there is not enough history. */
export function periodReturn(
  s: Series,
  months: number,
  endIndex = s.dates.length - 1,
): PeriodReturn | null {
  const end = s.dates[endIndex];
  const start = indexOnOrBefore(s.dates, addMonths(end, -months));
  if (start < 0) return null;
  return {
    value: annualise(s.values[endIndex] / s.values[start], months),
    from: s.dates[start],
    to: end,
    startValue: s.values[start],
    endValue: s.values[endIndex],
  };
}

/** Return of every window of `months`, ending every `step` observations. */
export function rollingReturns(s: Series, months: number, step = 1): Series {
  const dates: string[] = [];
  const values: number[] = [];
  const last = s.dates.length - 1;
  // Count back from the last date so the latest window is always included.
  for (let i = last % step; i <= last; i += step) {
    const r = periodReturn(s, months, i);
    if (r) {
      dates.push(r.to);
      values.push(r.value);
    }
  }
  return { dates, values };
}

/** Returns of the finished calendar months, stamped with the month-end date. */
export function monthlyReturns(s: Series): Series {
  const ends = fullMonthIndexes(s.dates);
  const dates: string[] = [];
  const values: number[] = [];
  for (let k = 1; k < ends.length; k++) {
    dates.push(s.dates[ends[k]]);
    values.push(s.values[ends[k]] / s.values[ends[k - 1]] - 1);
  }
  return { dates, values };
}

/** Rebases a series so its first value equals `base`. */
export function growthOf(s: Series, base = 10_000): Series {
  return { dates: s.dates, values: s.values.map((v) => (v / s.values[0]) * base) };
}

/** The part of a series in the last `months`; the whole series when it is shorter. */
export function lastMonths(s: Series, months: number): Series {
  const start = Math.max(
    0,
    indexOnOrBefore(s.dates, addMonths(s.dates[s.dates.length - 1], -months)),
  );
  return { dates: s.dates.slice(start), values: s.values.slice(start) };
}
