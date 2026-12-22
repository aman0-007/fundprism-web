import "server-only";
import { categoryById } from "@/config/universe";
import { contributions, type Attribution } from "@/lib/calculations/attribution";
import { indexOnOrBefore } from "@/lib/calculations/dates";
import type { FundMeta, Series } from "@/types";
import { benchmarkSeries, getFund, getMarket, navSeries } from "../load";
import { attributionMonths } from "../monthly";
import { fundAttribution } from "../views";

export interface ContributorRow {
  name: string;
  sector: string;
  value: number;
  averageWeight: number;
  /** The security's own return over the whole period. */
  ownReturn: number;
  monthsHeld: number;
  biggest: { month: string; growth: number; weight: number; ownReturn: number; value: number };
}
export interface AttributionPeriod {
  from: string;
  result: Attribution;
  months: number;
  /** Month-end date of the biggest month of each sector, in the order of result.sectors. */
  biggestMonths: string[];
  /** Fund NAV and index level at the start and end. */
  nav: [start: number, end: number];
  index: [start: number, end: number];
  /** Averages over the period: expense ratio in % a year, and cash as a fraction. */
  averageTer: number;
  averageCash: number;
  best: ContributorRow[];
  worst: ContributorRow[];
}
export interface AttributionData {
  meta: FundMeta;
  benchmarkName: string;
  asOf: string;
  periods: Record<string, AttributionPeriod | null>;
}

export const ATTRIBUTION_PERIODS = [12, 36, 60, 120];

export function attributionData(id: string): AttributionData {
  const { meta } = getFund(id);
  const m = getMarket();
  const total = m.monthEnds.length;
  const periods: AttributionData["periods"] = {};
  for (const n of ATTRIBUTION_PERIODS) {
    const result = fundAttribution(id, n);
    if (!result) {
      periods[n] = null;
      continue;
    }
    const rows = contributions(attributionMonths(id, n), m.securityReturns).map((c): ContributorRow => ({
      name: m.securities[c.id].name,
      sector: m.securities[c.id].sector,
      value: c.value,
      averageWeight: c.averageWeight,
      monthsHeld: c.monthsHeld,
      biggest: { ...c.biggest, month: m.monthEnds[c.biggest.month] },
      ownReturn: m.securityReturns[c.id].slice(total - n).reduce((g, r) => g * (1 + r), 1) - 1,
    }));
    const from = n === total ? m.dates[0] : m.monthEnds[total - n - 1];
    const ends = (s: Series): [number, number] => [s.values[indexOnOrBefore(s.dates, from)], s.values.at(-1)!];
    const records = getFund(id).months.slice(-n);
    periods[n] = {
      from, months: n, result, nav: ends(navSeries(id)), index: ends(benchmarkSeries(meta.category)),
      biggestMonths: result.sectors.map((s) => m.monthEnds[s.biggest.month]),
      averageTer: records.reduce((s, r) => s + r.ter, 0) / n, averageCash: records.reduce((s, r) => s + r.cash, 0) / n,
      best: rows.slice(0, 5), worst: rows.slice(-5).reverse(),
    };
  }
  return { meta, benchmarkName: categoryById(meta.category).benchmarkName, asOf: m.asOf, periods };
}
