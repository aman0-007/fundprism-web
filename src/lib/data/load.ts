import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { CategoryId, FundData, FundMeta, Market, Series } from "@/types";

/** Reads the generated JSON while the site is being built. */
const cache = new Map<string, unknown>();
function read<T>(file: string): T {
  if (!cache.has(file)) {
    cache.set(file, JSON.parse(readFileSync(path.join(process.cwd(), "public/data", file), "utf8")));
  }
  return cache.get(file) as T;
}

export const getMarket = () => read<Market>("market.json");
export const getFunds = () => read<FundMeta[]>("funds.json");
export const getFund = (id: string) => read<FundData>(`funds/${id}.json`);
export const fundsIn = (category: CategoryId) => getFunds().filter((f) => f.category === category);

export function navSeries(id: string): Series {
  const f = getFund(id);
  return { dates: getMarket().dates.slice(f.startIndex), values: f.nav };
}

export function benchmarkSeries(category: CategoryId): Series {
  const m = getMarket();
  return { dates: m.dates, values: m.benchmarks[category] };
}
