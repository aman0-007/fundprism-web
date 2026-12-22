import type { RiskLevel } from "@/config/riskometer";

export type CategoryId = "large-cap" | "flexi-cap" | "small-cap" | "corporate-bond";
export type AssetClass = "equity" | "debt";

export interface Category {
  id: CategoryId;
  name: string;
  assetClass: AssetClass;
  benchmarkId: CategoryId;
  benchmarkName: string;
}

export interface Amc {
  id: string;
  name: string;
}

/** One line of the fund list. Small enough to load for every fund at once. */
export interface FundMeta {
  id: string;
  name: string;
  amcId: string;
  amcName: string;
  category: CategoryId;
  assetClass: AssetClass;
  launchDate: string;
  manager: string;
  managerSince: string;
  aum: number; // ₹ crore, latest month-end
  ter: number; // % a year, latest month-end
  riskometer: RiskLevel;
  exitLoad: string;
  minSip: number;
}

/** [security index, weight at the start of the month as a fraction] */
export type Holding = [number, number];

export interface MonthRecord {
  month: string; // month-end date
  aum: number;
  netFlow: number;
  ter: number;
  turnover: number; // trailing 12 months, %
  cash: number; // weight at the start of the month
  holdings: Holding[];
}

export interface FundData {
  meta: FundMeta;
  /** Index into Market.dates where this fund's NAV history starts. */
  startIndex: number;
  nav: number[];
  months: MonthRecord[];
}

export interface Security {
  name: string;
  assetClass: AssetClass;
  sector: string;
  cap?: "large" | "mid" | "small";
  style?: "value" | "blend" | "growth";
  pe?: number;
  pb?: number;
  rating?: "Sovereign" | "AAA" | "AA+" | "AA";
  duration?: number; // years
  yield?: number; // %
}

export interface Market {
  asOf: string;
  dates: string[];
  monthEnds: string[];
  benchmarks: Record<CategoryId, number[]>;
  securities: Security[];
  /** securityReturns[security][month], as a fraction */
  securityReturns: number[][];
  /** benchmarkWeights[category][month] = holdings at the start of that month */
  benchmarkWeights: Record<CategoryId, Holding[][]>;
}

export interface Series {
  dates: string[];
  values: number[];
}
