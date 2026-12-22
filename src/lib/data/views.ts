import "server-only";
import { categoryById } from "@/config/universe";
import { attribution, type Attribution } from "@/lib/calculations/attribution";
import { median, rankPeers, type Quartile } from "@/lib/calculations/peers";
import { PERIODS, periodReturn, rollingReturns, type PeriodId } from "@/lib/calculations/returns";
import { RISK_MONTHS, sharpe, volatility } from "@/lib/calculations/risk";
import type { CategoryId, FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, getMarket, navSeries } from "./load";
import { attributionMonths } from "./monthly";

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
export interface BoardRow {
  fund: FundMeta;
  cells: Record<PeriodId, BoardCell | null>;
}
/** Dates used for each period, and the index return over them. */
export type PeriodInfo = Record<PeriodId, { from: string; to: string; benchmark: number }>;
export interface RiskPoint {
  id: string;
  name: string;
  ret: number;
  vol: number;
  sharpe: number;
  aum: number;
  quartile: Quartile;
}
export interface CategoryView {
  id: CategoryId;
  rows: BoardRow[];
  periods: PeriodInfo;
  risk: RiskPoint[];
}

const views = new Map<CategoryId, CategoryView>();

export function categoryView(id: CategoryId): CategoryView {
  const cached = views.get(id);
  if (cached) return cached;
  const funds = fundsIn(id);
  const navs = funds.map((f) => navSeries(f.id));
  const benchmark = benchmarkSeries(id);
  const rows: BoardRow[] = funds.map((fund) => ({ fund, cells: {} as BoardRow["cells"] }));
  const periods = {} as CategoryView["periods"];

  for (const p of PERIODS) {
    const returns = navs.map((s) => periodReturn(s, p.months));
    const values = returns.map((r) => r?.value ?? null);
    const b = periodReturn(benchmark, p.months)!;
    periods[p.id] = { from: b.from, to: b.to, benchmark: b.value };
    rankPeers(values).forEach((r, i) => {
      rows[i].cells[p.id] = r && { value: values[i]!, ...r, startNav: returns[i]!.startValue, endNav: returns[i]!.endValue };
    });
  }

  const risk = funds.flatMap((f, i): RiskPoint[] => {
    const vol = volatility(navs[i]);
    const ret = periodReturn(navs[i], RISK_MONTHS);
    const ratio = sharpe(navs[i]);
    const cell = rows[i].cells["3Y"];
    if (vol === null || !ret || ratio === null || !cell) return [];
    return [{ id: f.id, name: f.name, ret: ret.value, vol, sharpe: ratio, aum: f.aum, quartile: cell.quartile }];
  });

  const view = { id, rows, periods, risk };
  views.set(id, view);
  return view;
}

/** What the evidence panel needs to explain any return in a category. */
export interface PeerReturns {
  benchmarkName: string;
  periods: PeriodInfo;
  funds: { id: string; name: string; ter: number; cells: BoardRow["cells"] }[];
}
export function peerReturns(id: CategoryId): PeerReturns {
  const view = categoryView(id);
  return {
    benchmarkName: categoryById(id).benchmarkName,
    periods: view.periods,
    funds: view.rows.map(({ fund, cells }) => ({ id: fund.id, name: fund.name, ter: fund.ter, cells })),
  };
}

const medians = new Map<string, Series>();

/** Middle rolling return of all funds in the category that existed on each date. */
export function medianRolling(category: CategoryId, months: number, step: number): Series {
  const key = `${category}-${months}-${step}`;
  if (!medians.has(key)) {
    const byDate = new Map<string, number[]>();
    for (const f of fundsIn(category)) {
      const s = navSeries(f.id);
      // Align every fund to the same sampling days, counted back from the last date.
      const r = rollingReturns(s, months, step);
      r.dates.forEach((d, i) => byDate.set(d, [...(byDate.get(d) ?? []), r.values[i]]));
    }
    const dates = [...byDate.keys()].sort();
    medians.set(key, { dates, values: dates.map((d) => median(byDate.get(d)!)) });
  }
  return medians.get(key)!;
}

/** Attribution over the last `months` full months; null when the fund is younger. */
export function fundAttribution(id: string, months: number): Attribution | null {
  const market = getMarket();
  if (getFund(id).months.length < months) return null;
  return attribution(attributionMonths(id, months), market.securityReturns, market.securities);
}
