import "server-only";
import { monthlyReturns } from "@/lib/calculations/returns";
import type { AttributionMonth } from "@/lib/calculations/attribution";
import type { CategoryId, Holding, Series } from "@/types";
import { benchmarkSeries, getFund, getMarket, navSeries } from "./load";

/** Trims digits nobody sees, to keep the pages light. */
export const trim = (x: number[], dp = 5) => x.map((v) => Number(v.toFixed(dp)));
export const trimSeries = (s: Series, dp = 5): Series => ({ dates: s.dates, values: trim(s.values, dp) });

export const fundMonthly = (id: string): Series => monthlyReturns(navSeries(id));

/** Benchmark monthly returns for the same months as the last `count` fund months. */
export const benchmarkMonthly = (category: CategoryId, count: number): number[] =>
  monthlyReturns(benchmarkSeries(category)).values.slice(-count);

/** Turns start-of-month weights into weights at the end of that month. */
export function endWeights(holdings: Holding[], month: number): { holdings: Holding[]; cash: number } {
  const returns = getMarket().securityReturns;
  const grown = holdings.map(([i, w]): Holding => [i, w * (1 + returns[i][month])]);
  const cash = Math.max(0, 1 - holdings.reduce((s, [, w]) => s + w, 0));
  const total = cash + grown.reduce((s, [, w]) => s + w, 0);
  return { holdings: grown.map(([i, w]): Holding => [i, w / total]).sort((a, b) => b[1] - a[1]), cash: cash / total };
}

/** Holdings, benchmark weights and return for each of the last `count` months. */
export function attributionMonths(id: string, count: number): AttributionMonth[] {
  const fund = getFund(id);
  const market = getMarket();
  const returns = fundMonthly(id).values.slice(-count);
  const first = market.monthEnds.length - count;
  return fund.months.slice(-count).map((m, k) => ({
    month: first + k,
    fund: m.holdings,
    benchmark: market.benchmarkWeights[fund.meta.category][first + k],
    fundReturn: returns[k],
  }));
}
