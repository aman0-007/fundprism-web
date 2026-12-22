import "server-only";
import { categoryById } from "@/config/universe";
import { splitGap, type GapSplit } from "@/lib/calculations/market-risk";
import { RISK_FREE_RATE } from "@/lib/calculations/risk";
import type { FactorExposure, FundMeta } from "@/types";
import { getFund } from "../load";
import { pairedMonthly } from "../monthly";

export interface DriverPeriod extends GapSplit {
  from: string;
  to: string;
  months: number;
}
export interface DriversData {
  meta: FundMeta;
  benchmarkName: string;
  periods: Record<string, DriverPeriod | null>;
  factors: FactorExposure | null;
}

export const DRIVER_PERIODS = [12, 36, 60];

export function driverPeriod(id: string, months: number): DriverPeriod | null {
  const { dates, fund, index } = pairedMonthly(id);
  if (dates.length < months) return null;
  return { ...splitGap(fund.slice(-months), index.slice(-months), RISK_FREE_RATE), from: dates.at(-months)!, to: dates.at(-1)!, months };
}

export function driversData(id: string): DriversData {
  const { meta, factors } = getFund(id);
  return {
    meta, factors,
    benchmarkName: categoryById(meta.category).benchmarkName,
    periods: Object.fromEntries(DRIVER_PERIODS.map((n) => [n, driverPeriod(id, n)])),
  };
}
