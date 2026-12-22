import "server-only";
import { categoryById } from "@/config/universe";
import type { HeatRow } from "@/components/charts/MonthHeatmap";
import { median } from "@/lib/calculations/peers";
import { calendarYears, type YearReturn } from "@/lib/calculations/performance";
import { PERIODS, periodReturn } from "@/lib/calculations/returns";
import type { CategoryId, FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, navSeries } from "../load";
import { benchmarkMonthly, fundMonthly, trim } from "../monthly";
import { categoryView, peerReturns, type PeerReturns } from "../views";

export interface PerformanceData {
  meta: FundMeta;
  benchmarkName: string;
  peers: PeerReturns;
  nav: Series;
  /** Benchmark on the same dates as `nav`. */
  benchmark: number[];
  trailing: { period: string; fund: number | null; benchmark: number; median: number }[];
  years: { year: number; partial: boolean; fund: number; benchmark: number; median: number }[];
  monthly: HeatRow[];
  excess: HeatRow[];
  /** Share of months that ended below zero, and below the benchmark. */
  losing: number;
  beaten: number;
}

const yearCache = new Map<CategoryId, YearReturn[][]>();
/** Calendar-year returns of every fund in a category, in fund order. */
export function categoryYears(category: CategoryId): YearReturn[][] {
  if (!yearCache.has(category)) yearCache.set(category, fundsIn(category).map((f) => calendarYears(navSeries(f.id))));
  return yearCache.get(category)!;
}
export function performanceData(id: string): PerformanceData {
  const { meta } = getFund(id);
  const nav = navSeries(id);
  const full = benchmarkSeries(meta.category);
  const view = categoryView(meta.category);
  const cells = view.rows.find((r) => r.fund.id === id)!.cells;

  const benchYears = new Map(calendarYears(full).map((y) => [y.year, y.value]));
  const peerYears = categoryYears(meta.category);

  const f = fundMonthly(id);
  const b = benchmarkMonthly(meta.category, f.values.length);
  const grid = (values: number[], total: (year: number) => number | null): HeatRow[] => {
    const rows = new Map<number, HeatRow>();
    f.dates.forEach((d, i) => {
      const year = Number(d.slice(0, 4));
      const row = rows.get(year) ?? { year, months: Array(12).fill(null), total: total(year) };
      row.months[Number(d.slice(5, 7)) - 1] = Number(values[i].toFixed(5));
      rows.set(year, row);
    });
    return [...rows.values()].reverse();
  };
  const compound = (values: number[], year: number) =>
    f.dates.reduce((g, d, i) => (Number(d.slice(0, 4)) === year ? g * (1 + values[i]) : g), 1) - 1;

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    peers: peerReturns(meta.category),
    nav: { dates: nav.dates, values: trim(nav.values, 3) },
    benchmark: trim(full.values.slice(-nav.dates.length), 2),
    trailing: PERIODS.map((p) => ({
      period: p.id,
      fund: cells[p.id]?.value ?? null,
      benchmark: periodReturn(full, p.months)!.value,
      median: median(view.rows.flatMap((r) => (r.cells[p.id] ? [r.cells[p.id]!.value] : []))),
    })),
    years: calendarYears(nav).map((y) => ({
      year: y.year,
      partial: y.partial,
      fund: y.value,
      benchmark: benchYears.get(y.year)!,
      median: median(peerYears.flatMap((p) => p.filter((x) => x.year === y.year).map((x) => x.value))),
    })),
    monthly: grid(f.values, (y) => compound(f.values, y)),
    excess: grid(f.values.map((v, i) => v - b[i]), (y) => compound(f.values, y) - compound(b, y)),
    losing: f.values.filter((v) => v < 0).length / f.values.length,
    beaten: f.values.filter((v, i) => v < b[i]).length / f.values.length,
  };
}
