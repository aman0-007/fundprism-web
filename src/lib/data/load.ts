import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { categoryById } from "@/config/universe";
import type { CategoryId, FundData, FundMeta, Industry, Market, Series } from "@/types";

/** Reads the files written by `npm run data`, while the site is being built. */
const cache = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}
const read = <T>(file: string): T => once(file, () => JSON.parse(readFileSync(path.join(process.cwd(), "data", file), "utf8")));

export const getMarket = () => read<Market>("market.json");
export const getFunds = () => read<FundMeta[]>("funds.json");
export const getFund = (id: string) => read<FundData>(`funds/${id}.json`);
export const getIndustry = () => read<Industry>("industry.json");
export const fundsIn = (category: CategoryId) => getFunds().filter((f) => f.category === category);

export const navSeries = (id: string) =>
  once(`nav:${id}`, (): Series => {
    const f = getFund(id);
    return { dates: getMarket().dates.slice(f.startIndex), values: f.nav };
  });

/** The category's index, from the first day it has a price. That can be later than the fund's. */
export const benchmarkSeries = (category: CategoryId) =>
  once(`index:${categoryById(category).benchmark}`, (): Series => {
    const m = getMarket();
    const b = m.benchmarks[categoryById(category).benchmark];
    return { dates: m.dates.slice(b.startIndex), values: b.values };
  });
