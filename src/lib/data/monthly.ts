import "server-only";
import { indexOnOrBefore } from "@/lib/calculations/dates";
import { monthlyReturns } from "@/lib/calculations/returns";
import type { Series } from "@/types";
import { benchmarkSeries, getFund, navSeries } from "./load";

/** Trims digits nobody sees, to keep the files light. */
export const trim = (x: number[], dp = 5) => x.map((v) => Number(v.toFixed(dp)));
export const trimSeries = (s: Series, dp = 5): Series => ({ dates: s.dates, values: trim(s.values, dp) });

/** A series from `start` on; all of it when it begins later. */
export const from = (s: Series, start: string): Series => {
  const i = Math.max(0, indexOnOrBefore(s.dates, start));
  return { dates: s.dates.slice(i), values: s.values.slice(i) };
};

const months = new Map<string, { own: Series; both: { dates: string[]; fund: number[]; index: number[] } }>();

function monthsOf(id: string) {
  if (!months.has(id)) {
    const own = monthlyReturns(navSeries(id));
    const index = monthlyReturns(benchmarkSeries(getFund(id).meta.category)).values;
    // Both end on the same month, so the shorter one decides how far back they pair up.
    const n = Math.min(own.values.length, index.length);
    const tail = <T>(x: T[]) => x.slice(x.length - n);
    months.set(id, { own, both: { dates: tail(own.dates), fund: tail(own.values), index: tail(index) } });
  }
  return months.get(id)!;
}

export const fundMonthly = (id: string): Series => monthsOf(id).own;
/** Returns of the fund and its index in the months both have. */
export const pairedMonthly = (id: string) => monthsOf(id).both;
