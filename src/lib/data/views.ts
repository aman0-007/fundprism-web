import "server-only";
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
}
export interface BoardRow {
  fund: FundMeta;
  cells: Record<PeriodId, BoardCell | null>;
}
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
  periods: Record<PeriodId, { from: string; to: string }>;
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
    const values = navs.map((s) => periodReturn(s, p.months)?.value ?? null);
    const b = periodReturn(benchmark, p.months)!;
    periods[p.id] = { from: b.from, to: b.to };
    rankPeers(values).forEach((r, i) => {
      rows[i].cells[p.id] = r && { value: values[i]!, ...r };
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
