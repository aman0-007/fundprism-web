import "server-only";
import { categoryById } from "@/config/universe";
import { median, rankPeers, type Quartile } from "@/lib/calculations/peers";
import { PERIODS, monthlyReturns, periodReturn, rollingReturns, type PeriodId } from "@/lib/calculations/returns";
import { RISK_MONTHS, capture, ratios } from "@/lib/calculations/risk";
import type { CategoryId, FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, navSeries } from "./load";

/** Data shaped for the screens. Everything here runs once, at build time. */

export interface BoardCell {
  value: number;
  rank: number;
  count: number;
  quartile: Quartile;
  gapToMedian: number;
  startNav: number;
  endNav: number;
}
export type Cells = Record<PeriodId, BoardCell | null>;
export interface BoardRow {
  fund: FundMeta;
  cells: Cells;
}
/** Dates used for each period, and the index return over them; null when the index is younger. */
export type PeriodInfo = Record<PeriodId, { from: string; to: string; benchmark: number | null }>;
export interface RiskPoint {
  id: string;
  name: string;
  /** Return a year up to today, as in the rankings. */
  ret: number;
  /** Return a year over the 36 full months behind the volatility and the Sharpe ratio. */
  cagr: number;
  vol: number;
  sharpe: number;
  aum: number | null;
  quartile: Quartile;
}
/** Everything about one category that its funds share. The browser loads it once. */
export interface CategoryView {
  id: CategoryId;
  benchmarkName: string;
  rows: BoardRow[];
  periods: PeriodInfo;
  risk: RiskPoint[];
  captures: { id: string; name: string; up: number; down: number }[];
}

const views = new Map<CategoryId, CategoryView>();
const short = (v: number) => Number(v.toFixed(6));

export function categoryView(id: CategoryId): CategoryView {
  const cached = views.get(id);
  if (cached) return cached;
  const funds = fundsIn(id);
  const navs = funds.map((f) => navSeries(f.id));
  const benchmark = benchmarkSeries(id);
  const rows: BoardRow[] = funds.map((fund) => ({ fund, cells: {} as Cells }));
  const periods = {} as PeriodInfo;

  for (const p of PERIODS) {
    const returns = navs.map((s) => periodReturn(s, p.months));
    const values = returns.map((r) => r?.value ?? null);
    const index = periodReturn(benchmark, p.months);
    const dates = index ?? returns.find((r) => r);
    periods[p.id] = { from: dates?.from ?? "", to: dates?.to ?? "", benchmark: index?.value ?? null };
    rankPeers(values).forEach((r, i) => {
      rows[i].cells[p.id] = r && { value: short(values[i]!), ...r, gapToMedian: short(r.gapToMedian), startNav: returns[i]!.startValue, endNav: returns[i]!.endValue };
    });
  }

  const risk = funds.flatMap((f, i): RiskPoint[] => {
    const months = monthlyReturns(navs[i]).values.slice(-RISK_MONTHS);
    const ret = periodReturn(navs[i], RISK_MONTHS);
    const cell = rows[i].cells["3Y"];
    if (months.length < RISK_MONTHS || !ret || !cell) return [];
    const r = ratios(months);
    return [{ id: f.id, name: f.name, ret: short(ret.value), cagr: short(r.cagr), vol: short(r.volatility), sharpe: short(r.sharpe), aum: f.aum, quartile: cell.quartile }];
  });
  const captures = funds.flatMap((f, i) => {
    const c = capture(navs[i], benchmark);
    return c ? [{ id: f.id, name: f.name, up: short(c.up), down: short(c.down) }] : [];
  });

  const view = { id, benchmarkName: categoryById(id).benchmarkName, rows, periods, risk, captures };
  views.set(id, view);
  return view;
}

const medians = new Map<string, Series>();

/** Middle rolling return of all funds in the category that existed on each date. */
export function medianRolling(category: CategoryId, months: number, step: number): Series {
  const key = `${category}-${months}-${step}`;
  if (!medians.has(key)) {
    const byDate = new Map<string, number[]>();
    for (const f of fundsIn(category)) {
      // Every fund is sampled on the same days, counted back from the last date.
      const r = rollingReturns(navSeries(f.id), months, step);
      r.dates.forEach((d, i) => {
        const list = byDate.get(d);
        if (list) list.push(r.values[i]);
        else byDate.set(d, [r.values[i]]);
      });
    }
    const dates = [...byDate.keys()].sort();
    medians.set(key, { dates, values: dates.map((d) => median(byDate.get(d)!)) });
  }
  return medians.get(key)!;
}
