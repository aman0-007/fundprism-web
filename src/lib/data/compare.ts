import "server-only";
import { capture } from "@/lib/calculations/risk";
import { calendarYears } from "@/lib/calculations/performance";
import type { BoardCell } from "@/lib/data/views";
import type { PeriodId } from "@/lib/calculations/returns";
import { CATEGORIES } from "@/config/universe";
import type { CategoryId, FundMeta, Holding } from "@/types";
import { benchmarkSeries, getFund, getFunds, getMarket, navSeries } from "./load";
import { endWeights, fundMonthly, trim } from "./monthly";
import { categoryView, peerReturns, type PeerReturns } from "./views";

export interface CompareFund {
  meta: FundMeta;
  cells: Record<PeriodId, BoardCell | null>;
  /** Monthly returns; the last one is the latest month. */
  monthly: number[];
  years: { year: number; value: number; partial: boolean }[];
  /** Latest weights: [security index, weight]. */
  holdings: Holding[];
  capture: { up: number; down: number } | null;
  volatility: number | null;
  sharpe: number | null;
}
export interface CompareData {
  funds: CompareFund[];
  securities: string[];
  peers: Record<CategoryId, PeerReturns>;
  asOf: string;
}

export function compareData(): CompareData {
  const market = getMarket();
  const last = market.monthEnds.length - 1;
  return {
    asOf: market.asOf,
    peers: Object.fromEntries(CATEGORIES.map((c) => [c.id, peerReturns(c.id)])) as CompareData["peers"],
    securities: market.securities.map((s) => s.name),
    funds: getFunds().map((meta) => {
      const view = categoryView(meta.category);
      const nav = navSeries(meta.id);
      const c = capture(nav, benchmarkSeries(meta.category));
      const risk = view.risk.find((r) => r.id === meta.id);
      return {
        meta,
        cells: view.rows.find((r) => r.fund.id === meta.id)!.cells,
        monthly: trim(fundMonthly(meta.id).values),
        years: calendarYears(nav).map((y) => ({ year: y.year, partial: y.partial, value: Number(y.value.toFixed(5)) })),
        holdings: endWeights(getFund(meta.id).months.at(-1)!.holdings, last).holdings.map(([i, w]): Holding => [i, Number(w.toFixed(5))]),
        capture: c && { up: c.up, down: c.down },
        volatility: risk?.vol ?? null,
        sharpe: risk?.sharpe ?? null,
      };
    }),
  };
}
