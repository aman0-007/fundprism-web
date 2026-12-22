import type { Holding } from "@/types";
import { mean } from "./risk";

/** How closely two runs of returns move together, from −1 to 1. */
export function correlation(a: number[], b: number[]): number {
  const ma = mean(a);
  const mb = mean(b);
  let ab = 0;
  let aa = 0;
  let bb = 0;
  a.forEach((x, i) => {
    ab += (x - ma) * (b[i] - mb);
    aa += (x - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  });
  return ab / Math.sqrt(aa * bb);
}

/** Share of two portfolios that is the same: the smaller weight of each shared holding, added up. */
export function overlap(a: Holding[], b: Holding[]): number {
  const other = new Map(b);
  return a.reduce((sum, [id, w]) => sum + Math.min(w, other.get(id) ?? 0), 0);
}
