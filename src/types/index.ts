import type { RiskLevel } from "@/config/riskometer";

export type CategoryId =
  | "large-cap" | "large-mid-cap" | "mid-cap" | "small-cap" | "multi-cap"
  | "flexi-cap" | "focused" | "value" | "contra" | "elss";

export interface Category {
  id: CategoryId;
  name: string;
  /** The category's name in the API. */
  sebi: string;
  /** Index the category is measured against, by its code in the API. */
  benchmark: string;
  benchmarkName: string;
}

/** One line of the fund list. Figures nobody has published are null. */
export interface FundMeta {
  id: string;
  /** AMFI scheme code of the direct, growth plan. */
  code: number;
  name: string;
  amcName: string;
  category: CategoryId;
  /** First day with a price in our data. Direct plans began in January 2013. */
  since: string;
  /** Day of its latest price. Some fund houses publish a day later than the rest. */
  pricedTo?: string;
  /** ₹ crore, average over the latest quarter, all plans of the fund. */
  aum: number | null;
  /** % a year. */
  ter: number | null;
  riskometer: RiskLevel | null;
  exitLoad: string | null;
  minSip: number | null;
  lockIn: number | null;
}

/** [position in Market.securities, weight as a fraction of the fund] */
export type Holding = [number, number];

export type CapSize = "large" | "mid" | "small";

export interface Security {
  name: string;
  /** "other" covers foreign shares, trusts and fund units. */
  kind: "equity" | "other";
  cap: CapSize | null;
  sector: string | null;
}

export interface Quarter {
  /** Last day of the quarter. */
  end: string;
  aum: number;
  /** Estimated money from investors; null when it could not be worked out. */
  flow: number | null;
}

export interface Portfolio {
  asOf: string;
  holdings: Holding[];
  /** Weights of what is not listed in `holdings`. */
  debt: number;
  cash: number;
}

export interface FactorExposure {
  asOf: string;
  months: number;
  /** Share of the fund's monthly moves that the factors explain, 0 to 1. */
  explained: number;
  alpha: number;
  factors: { id: string; beta: number; t: number }[];
}

export interface FundData {
  meta: FundMeta;
  /** Position in Market.dates where this fund's prices start. */
  startIndex: number;
  nav: number[];
  quarters: Quarter[];
  /** Expense ratio at each month-end, with the median of the category. */
  ter: { dates: string[]; fund: number[]; median: (number | null)[] };
  /** null when there is no list of holdings, or it is too incomplete to show. */
  portfolio: Portfolio | null;
  /** What an incomplete list adds up to, as a fraction. */
  incomplete: number | null;
  factors: FactorExposure | null;
}

/** Values start at `startIndex` in Market.dates and run to the last date. */
export interface IndexHistory {
  startIndex: number;
  values: number[];
}

export interface MarketEvent {
  name: string;
  from: string;
  to: string;
}

export interface Market {
  asOf: string;
  /** Every trading day, oldest first. */
  dates: string[];
  benchmarks: Record<string, IndexHistory>;
  securities: Security[];
  /** Latest index weights; an index without them is left out. */
  constituents: Record<string, Holding[]>;
  events: MarketEvent[];
}

/** Quarterly assets and flows of a fund house or a category. */
export interface AssetGroup {
  name: string;
  /** Zero before it began. */
  aum: number[];
  /** Estimated money from investors, and the effect of prices; null when not known. */
  flow: (number | null)[];
  market: (number | null)[];
}
export interface Industry {
  quarters: string[];
  categories: AssetGroup[];
  /** Fund houses over everything ("all") and inside each category. */
  houses: Record<string, AssetGroup[]>;
}

export interface Series {
  dates: string[];
  values: number[];
}
