import type { CategoryId } from "@/types";

/** Month-end assets and flows of one fund; zero before it launched. */
export interface FundAssets {
  id: string;
  name: string;
  amcId: string;
  amcName: string;
  category: CategoryId;
  aum: number[];
  flow: number[];
}

export interface HouseShare {
  amcId: string;
  name: string;
  aum: number;
  share: number;
  /** Assets of the house and of everyone, at the start of the look-back. */
  before: number;
  allBefore: number;
  all: number;
  /** Change in share over the look-back, as a fraction. */
  change: number;
  /** Net money added by investors over the look-back. */
  flow: number;
}

const total = (x: number[]) => x.reduce((a, b) => a + b, 0);

/** Adds up any monthly figure over a set of funds. */
export function sumMonths(funds: FundAssets[], key: "aum" | "flow"): number[] {
  const months = funds[0]?.[key].length ?? 0;
  return Array.from({ length: months }, (_, m) => total(funds.map((f) => f[key][m])));
}

/** Each fund house's share of assets now and `back` months ago, largest first. */
export function houseShares(funds: FundAssets[], back = 12): HouseShare[] {
  const all = sumMonths(funds, "aum");
  const now = all.length - 1;
  return [...new Set(funds.map((f) => f.amcId))]
    .map((amcId) => {
      const own = funds.filter((f) => f.amcId === amcId);
      const aum = sumMonths(own, "aum");
      const share = aum[now] / all[now];
      return { amcId, name: own[0].amcName, aum: aum[now], share, before: aum[now - back], allBefore: all[now - back], all: all[now], change: share - aum[now - back] / all[now - back], flow: total(sumMonths(own, "flow").slice(-back)) };
    })
    .sort((a, b) => b.aum - a.aum);
}

/** Splits the change in assets over `back` months into investor money and market movement. */
export function assetChange(funds: FundAssets[], back: number) {
  const aum = sumMonths(funds, "aum");
  const opening = aum[aum.length - 1 - back];
  const closing = aum[aum.length - 1];
  const flow = total(sumMonths(funds, "flow").slice(-back));
  return { opening, closing, flow, market: closing - opening - flow };
}
