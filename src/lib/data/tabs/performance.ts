import "server-only";
import type { HeatRow } from "@/components/charts/MonthHeatmap";
import { categoryById } from "@/config/universe";
import { median } from "@/lib/calculations/peers";
import { calendarYears, type YearReturn } from "@/lib/calculations/performance";
import { PERIODS } from "@/lib/calculations/returns";
import type { CategoryId, FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, navSeries } from "../load";
import { from, fundMonthly, pairedMonthly, trimSeries } from "../monthly";
import { categoryView } from "../views";

export interface PerformanceData {
  meta: FundMeta;
  benchmarkName: string;
  nav: Series;
  /** Begins on the fund's first day, or later when the index is younger. */
  benchmark: Series;
  trailing: { period: string; fund: number | null; benchmark: number | null; median: number | null }[];
  years: { year: number; partial: boolean; fund: number; benchmark: number | null; median: number }[];
  monthly: HeatRow[];
  excess: HeatRow[];
  /** Share of months that ended below zero, and below the index. */
  losing: number;
  beaten: number | null;
}

const yearCache = new Map<CategoryId, YearReturn[][]>();
/** Calendar-year returns of every fund in a category, in fund order. */
export function categoryYears(category: CategoryId): YearReturn[][] {
  if (!yearCache.has(category)) yearCache.set(category, fundsIn(category).map((f) => calendarYears(navSeries(f.id))));
  return yearCache.get(category)!;
}

/** Lays monthly values out as one row a year, latest first. */
function grid(dates: string[], values: number[], total: (year: number) => number): HeatRow[] {
  const rows = new Map<number, HeatRow>();
  dates.forEach((d, i) => {
    const year = Number(d.slice(0, 4));
    const row = rows.get(year) ?? { year, months: Array(12).fill(null), total: total(year) };
    row.months[Number(d.slice(5, 7)) - 1] = Number(values[i].toFixed(5));
    rows.set(year, row);
  });
  return [...rows.values()].reverse();
}
const compound = (dates: string[], values: number[], year: number) =>
  dates.reduce((g, d, i) => (Number(d.slice(0, 4)) === year ? g * (1 + values[i]) : g), 1) - 1;

export function performanceData(id: string): PerformanceData {
  const { meta } = getFund(id);
  const nav = navSeries(id);
  const full = benchmarkSeries(meta.category);
  const view = categoryView(meta.category);
  const { cells } = view.rows.find((r) => r.fund.id === id)!;
  const benchYears = new Map(calendarYears(full).map((y) => [y.year, y.value]));
  const peerYears = categoryYears(meta.category);
  const f = fundMonthly(id);
  const both = pairedMonthly(id);

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    nav: trimSeries(nav, 3),
    benchmark: trimSeries(from(full, nav.dates[0]), 3),
    trailing: PERIODS.map((p) => {
      const known = view.rows.flatMap((r) => (r.cells[p.id] ? [r.cells[p.id]!.value] : []));
      return { period: p.id, fund: cells[p.id]?.value ?? null, benchmark: view.periods[p.id].benchmark, median: known.length ? median(known) : null };
    }),
    years: calendarYears(nav).map((y) => ({
      year: y.year,
      partial: y.partial,
      fund: y.value,
      benchmark: benchYears.get(y.year) ?? null,
      median: median(peerYears.flatMap((p) => p.filter((x) => x.year === y.year).map((x) => x.value))),
    })),
    monthly: grid(f.dates, f.values, (y) => compound(f.dates, f.values, y)),
    excess: grid(both.dates, both.fund.map((v, i) => v - both.index[i]), (y) => compound(both.dates, both.fund, y) - compound(both.dates, both.index, y)),
    losing: f.values.filter((v) => v < 0).length / f.values.length,
    beaten: both.dates.length ? both.fund.filter((v, i) => v < both.index[i]).length / both.dates.length : null,
  };
}
