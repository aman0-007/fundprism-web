import type { AssetGroup } from "@/types";

/** Quarters in a year, the usual look-back. */
export const YEAR = 4;

export interface HouseShare {
  name: string;
  aum: number;
  share: number;
  /** Assets of the house and of everyone, at the start of the look-back. */
  before: number;
  allBefore: number;
  all: number;
  /** Change in share over the look-back, as a fraction. */
  change: number;
  /** Net money added by investors over the look-back; null when no quarter is known. */
  flow: number | null;
}

const total = (x: number[]) => x.reduce((a, b) => a + b, 0);

/** Assets of several groups together, quarter by quarter. */
export function sumAssets(groups: AssetGroup[]): number[] {
  return Array.from({ length: groups[0]?.aum.length ?? 0 }, (_, q) => total(groups.map((g) => g.aum[q])));
}

/** Known values of the last `back` quarters added up; null when there are none. */
function sumKnown(groups: AssetGroup[], key: "flow" | "market", back: number): number | null {
  const known = groups.flatMap((g) => g[key].slice(-back)).filter((v): v is number => v !== null);
  return known.length ? total(known) : null;
}

export interface AssetChange {
  opening: number;
  closing: number;
  flow: number | null;
  market: number | null;
  /** Change that the data does not split into investors and market. */
  unsplit: number;
}
export function assetChange(groups: AssetGroup[], back = YEAR): AssetChange {
  const aum = sumAssets(groups);
  const opening = aum[aum.length - 1 - back];
  const closing = aum[aum.length - 1];
  const flow = sumKnown(groups, "flow", back);
  const market = sumKnown(groups, "market", back);
  return { opening, closing, flow, market, unsplit: closing - opening - (flow ?? 0) - (market ?? 0) };
}

/** Each fund house's share of assets now and `back` quarters ago, largest first. */
export function houseShares(houses: AssetGroup[], back = YEAR): HouseShare[] {
  const all = sumAssets(houses);
  const now = all.length - 1;
  return houses
    .filter((h) => h.aum[now] > 0)
    .map((h) => {
      const share = h.aum[now] / all[now];
      return { name: h.name, aum: h.aum[now], share, before: h.aum[now - back], allBefore: all[now - back], all: all[now], change: share - h.aum[now - back] / all[now - back], flow: sumKnown([h], "flow", back) };
    })
    .sort((a, b) => b.aum - a.aum);
}

/** Wider groups that categories belong to, so that fifty of them fit in one chart. */
export const FAMILIES = ["Share funds", "Index funds and ETFs", "Mixed funds", "Debt funds", "Other"] as const;
export type Family = (typeof FAMILIES)[number];

const EQUITY = /large|mid cap|small cap|multi cap|flexi cap|elss|focused|value|contra|dividend yield|sectoral|thematic/i;
export function familyOf(category: string): Family {
  if (/index|etf|fund of funds|fof/i.test(category)) return "Index funds and ETFs";
  if (/hybrid|arbitrage|balanced|asset allocation|equity savings/i.test(category)) return "Mixed funds";
  if (/liquid|overnight|money market|duration|bond|debt|gilt|floater|credit risk|banking|income|fixed term/i.test(category)) return "Debt funds";
  return EQUITY.test(category) ? "Share funds" : "Other";
}

export const inFamily = (categories: AssetGroup[], family: Family) => categories.filter((c) => familyOf(c.name) === family);
