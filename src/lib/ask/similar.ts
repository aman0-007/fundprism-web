import { correlation } from "@/lib/calculations/compare";
import type { AskFile, AskFund } from "./types";

export interface Similar {
  fund: AskFund;
  /** Share of the portfolio in common; null when one of the two has no complete list of holdings. */
  shared: number | null;
  /** Of monthly returns over the months both have, up to 36; null under two years. */
  correlation: number | null;
}

const ENOUGH_MONTHS = 24;

/** Every other fund, the most alike first: by shared holdings where we know them, otherwise by how closely they move together. */
export function similarTo(id: string, { funds, companies }: AskFile): Similar[] {
  const at = funds.findIndex((f) => f.id === id);
  const own = funds[at];
  const shared = new Array<number>(funds.length).fill(0);
  if (own.holds) {
    for (const { by } of companies) {
      const mine = by.find(([i]) => i === at)?.[1];
      if (mine) for (const [i, w] of by) shared[i] += Math.min(mine, w);
    }
  }
  const list = funds.flatMap((fund, i): Similar[] => {
    if (i === at) return [];
    const n = Math.min(own.monthly.length, fund.monthly.length);
    return [{ fund, shared: own.holds && fund.holds ? shared[i] : null, correlation: n >= ENOUGH_MONTHS ? correlation(own.monthly.slice(-n), fund.monthly.slice(-n)) : null }];
  });
  const key = (s: Similar) => (own.holds ? s.shared : s.correlation) ?? -2;
  return list.sort((a, b) => key(b) - key(a));
}
