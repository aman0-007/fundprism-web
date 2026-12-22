import "server-only";
import { calendarYears } from "@/lib/calculations/performance";
import type { FundMeta, Holding } from "@/types";
import { getFund, getMarket, navSeries } from "./load";
import { fundMonthly, trim } from "./monthly";
import type { Cells } from "./views";
import { categoryView } from "./views";

export interface CompareFund {
  meta: FundMeta;
  cells: Cells;
  /** Monthly returns; the last one is the latest full month. */
  monthly: number[];
  years: { year: number; value: number; partial: boolean }[];
  /** Latest weights, or null when they are not in the data. */
  portfolio: { asOf: string; holdings: Holding[]; /** Names of the holdings, in the same order. */ names: string[] } | null;
  capture: { up: number; down: number } | null;
  volatility: number | null;
  sharpe: number | null;
}

export function compareFund(id: string): CompareFund {
  const { meta, portfolio } = getFund(id);
  const { securities } = getMarket();
  const view = categoryView(meta.category);
  const risk = view.risk.find((r) => r.id === id);
  return {
    meta,
    cells: view.rows.find((r) => r.fund.id === id)!.cells,
    monthly: trim(fundMonthly(id).values),
    years: calendarYears(navSeries(id)).map((y) => ({ year: y.year, partial: y.partial, value: Number(y.value.toFixed(5)) })),
    portfolio: portfolio && { asOf: portfolio.asOf, holdings: portfolio.holdings.map(([i, w]): Holding => [i, Number(w.toFixed(5))]), names: portfolio.holdings.map(([i]) => securities[i].name) },
    capture: view.captures.find((c) => c.id === id) ?? null,
    volatility: risk?.vol ?? null,
    sharpe: risk?.sharpe ?? null,
  };
}
