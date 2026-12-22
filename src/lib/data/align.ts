import { daysBetween } from "@/lib/calculations/dates";

/** Turns the raw prices of many funds into one shared calendar. */

export type Price = [date: string, value: number];

/** A share fund cannot move this much in a day, so such a step is a change of face value or a filing error. */
const IMPOSSIBLE_MOVE = 0.25;
/** A longer silence means the earlier prices belong to a different spell of the fund. */
const LONGEST_GAP = 20;

/** Drops bad prices, and everything before a break in the history. */
export function clean(prices: Price[]): { prices: Price[]; cutAt: string | null } {
  const good = prices.filter(([, v]) => v > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  let start = 0;
  for (let i = 1; i < good.length; i++) {
    if (Math.abs(good[i][1] / good[i - 1][1] - 1) > IMPOSSIBLE_MOVE || daysBetween(good[i - 1][0], good[i][0]) > LONGEST_GAP) start = i;
  }
  return { prices: good.slice(start), cutAt: start ? good[start][0] : null };
}

/** Days on which most running funds had a price. Odd weekend prices from one fund house are left out. */
export function tradingDays(all: Price[][], from: string): string[] {
  const priced = new Map<string, number>();
  for (const p of all) for (const [d] of p) if (d >= from) priced.set(d, (priced.get(d) ?? 0) + 1);
  const spans = all.filter((p) => p.length).map((p) => [p[0][0], p[p.length - 1][0]]);
  return [...priced].filter(([d, n]) => n >= 0.6 * Math.max(1, spans.filter(([a, b]) => a <= d && b >= d).length) && n >= 0.3 * spans.filter(([a]) => a <= d).length).map(([d]) => d).sort();
}

/** The latest price on or before each day, from the first priced day. */
export function onCalendar(prices: Price[], dates: string[]): { startIndex: number; values: number[] } {
  const startIndex = prices.length ? dates.findIndex((d) => d >= prices[0][0]) : -1;
  if (startIndex < 0) return { startIndex: dates.length, values: [] };
  let k = 0;
  const values = dates.slice(startIndex).map((d) => {
    while (k + 1 < prices.length && prices[k + 1][0] <= d) k++;
    return prices[k][1];
  });
  return { startIndex, values };
}
