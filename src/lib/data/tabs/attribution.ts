import "server-only";
import { categoryById } from "@/config/universe";
import { contributions, type Attribution } from "@/lib/calculations/attribution";
import type { FundMeta } from "@/types";
import { getFund, getMarket } from "../load";
import { attributionMonths } from "../monthly";
import { fundAttribution } from "../views";

export interface ContributorRow {
  name: string;
  sector: string;
  value: number;
  averageWeight: number;
  /** The security's own return over the whole period. */
  ownReturn: number;
}
export interface AttributionPeriod {
  from: string;
  result: Attribution;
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
      ownReturn: m.securityReturns[c.id].slice(total - n).reduce((g, r) => g * (1 + r), 1) - 1,
    }));
    periods[n] = { from: n === total ? m.dates[0] : m.monthEnds[total - n - 1], result, best: rows.slice(0, 5), worst: rows.slice(-5).reverse() };
  }
  return { meta, benchmarkName: categoryById(meta.category).benchmarkName, asOf: m.asOf, periods };
}
