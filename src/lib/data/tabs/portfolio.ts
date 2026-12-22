import "server-only";
import { categoryById } from "@/config/universe";
import { overlap } from "@/lib/calculations/compare";
import type { CapSize, FundMeta, Holding } from "@/types";
import { fundsIn, getFund, getMarket } from "../load";

export interface Compared {
  name: string;
  fund: number;
  benchmark: number;
}
export interface HoldingRow {
  name: string;
  sector: string | null;
  weight: number;
  benchmark: number;
}
export interface PortfolioData {
  meta: FundMeta;
  benchmarkName: string;
  /** What the list adds up to when it is too incomplete to show. */
  incomplete: number | null;
  /** null when the fund's holdings are not in the data. */
  detail: null | {
    asOf: string;
    count: number;
    top10: number;
    mix: { shares: number; other: number; debt: number; cash: number };
    top: HoldingRow[];
    caps: { size: CapSize; fund: number; benchmark: number }[];
    /** Shares whose size is not known. */
    unsized: number;
    /** null when the index has no list of companies to compare with. */
    activeShare: number | null;
    /** Largest differences from the index, most overweight first. */
    bets: HoldingRow[];
    /** null until most of the money can be placed in a sector. */
    sectors: Compared[] | null;
    similar: { id: string; name: string; shared: number }[];
  };
}

const SECTOR_COVERAGE = 0.8;
const sum = (h: Holding[]) => h.reduce((t, [, w]) => t + w, 0);

export function portfolioData(id: string): PortfolioData {
  const { meta, portfolio, incomplete } = getFund(id);
  const category = categoryById(meta.category);
  const base = { meta, incomplete, benchmarkName: category.benchmarkName };
  if (!portfolio) return { ...base, detail: null };

  const { securities, constituents } = getMarket();
  const own = portfolio.holdings;
  const bench = constituents[category.benchmark] ?? [];
  const inFund = new Map(own);
  const inBench = new Map(bench);
  const row = (i: number): HoldingRow => ({ name: securities[i].name, sector: securities[i].sector, weight: inFund.get(i) ?? 0, benchmark: inBench.get(i) ?? 0 });
  const shares = own.filter(([i]) => securities[i].kind === "equity");
  const of = (h: Holding[], size: CapSize) => sum(h.filter(([i]) => securities[i].cap === size));
  const union = [...new Set([...inFund.keys(), ...inBench.keys()])];
  const gaps = union.map(row).sort((a, b) => b.weight - b.benchmark - (a.weight - a.benchmark));

  const sectorNames = [...new Set(union.flatMap((i) => securities[i].sector ?? []))];
  const inSector = (h: Holding[], name: string) => sum(h.filter(([i]) => securities[i].sector === name));
  const placed = sum(own.filter(([i]) => securities[i].sector)) / sum(own);

  return {
    ...base,
    detail: {
      asOf: portfolio.asOf,
      count: own.length,
      top10: sum(own.slice(0, 10)),
      mix: { shares: sum(shares), other: sum(own) - sum(shares), debt: portfolio.debt, cash: portfolio.cash },
      top: own.slice(0, 15).map(([i]) => row(i)),
      caps: (["large", "mid", "small"] as const).map((size) => ({ size, fund: of(shares, size), benchmark: of(bench, size) })),
      unsized: sum(shares.filter(([i]) => !securities[i].cap)),
      activeShare: !bench.length ? null : (union.reduce((t, i) => t + Math.abs((inFund.get(i) ?? 0) - (inBench.get(i) ?? 0)), 0) + Math.abs(1 - sum(own))) / 2,
      bets: bench.length ? [...gaps.slice(0, 6), ...gaps.slice(-6)] : [],
      sectors: !bench.length || placed < SECTOR_COVERAGE ? null : sectorNames.map((name) => ({ name, fund: inSector(own, name), benchmark: inSector(bench, name) })).sort((a, b) => b.fund - a.fund),
      similar: fundsIn(meta.category)
        .flatMap((f) => {
          const other = f.id === id ? null : getFund(f.id).portfolio;
          return other ? [{ id: f.id, name: f.name, shared: overlap(own, other.holdings) }] : [];
        })
        .sort((a, b) => b.shared - a.shared)
        .slice(0, 6),
    },
  };
}
