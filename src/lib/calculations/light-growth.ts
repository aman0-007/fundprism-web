import type { Series } from "@/types";
import { lastMonths } from "./returns";
import { drawdown } from "./risk";

/** Days between the prices a light line keeps: about one a week. */
const STEP = 5;

/** A series cut down for a growth chart, with the figures that must not be cut down. */
export interface LightGrowth {
  /** About one price a week, plus the exact first day of each period, so growth over it is right. */
  series: Series;
  /** Deepest fall in each period, by number of months, from every day's price. */
  falls: Record<number, number>;
}

/**
 * Keeps a chart small without changing what it says. The kept days move as new
 * prices arrive, so a fall must never be worked out from the light line.
 */
export function lightGrowth(s: Series, months: readonly number[]): LightGrowth {
  const last = s.dates.length - 1;
  const starts = new Set(months.map((m) => s.dates.length - lastMonths(s, m).dates.length));
  const keep = (_: unknown, i: number) => (last - i) % STEP === 0 || starts.has(i);
  return {
    series: { dates: s.dates.filter(keep), values: s.values.filter(keep) },
    falls: Object.fromEntries(months.map((m) => [m, drawdown(lastMonths(s, m)).max])),
  };
}
