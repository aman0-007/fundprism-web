import "server-only";
import { categoryById } from "@/config/universe";
import { rollingReturns } from "@/lib/calculations/returns";
import { capture, drawdown, type Capture, type Drawdown } from "@/lib/calculations/risk";
import type { FundData, FundMeta, Series } from "@/types";
import { benchmarkSeries, getFund, navSeries } from "./load";
import { from, trimSeries } from "./monthly";
import { medianRolling } from "./views";

const WINDOWS = [12, 36, 60] as const;
const STEP = 5; // one rolling window a week

export interface RollingSet {
  fund: Series;
  /** Starts later than the fund when the index is younger; can be empty. */
  benchmark: Series;
  median: Series;
  /** Windows that both cover, and the share of them in which the fund was ahead. */
  compared: number;
  beat: number | null;
}
export interface OverviewData {
  meta: FundMeta;
  benchmarkName: string;
  /** NAV on the days the deepest fall started and ended. */
  fallNav: { peak: number; trough: number };
  rolling: Record<string, RollingSet | null>;
  drawdown: Drawdown;
  benchmarkDrawdown: Drawdown;
  capture: Capture | null;
  ter: FundData["ter"];
}

export const lightFall = (d: Drawdown): Drawdown => ({ ...d, series: trimSeries(d.series, 4) });

export function overviewData(id: string): OverviewData {
  const { meta, ter } = getFund(id);
  const nav = navSeries(id);
  const benchmark = from(benchmarkSeries(meta.category), nav.dates[0]);
  const fall = drawdown(nav);

  const rolling: OverviewData["rolling"] = {};
  for (const w of WINDOWS) {
    const fund = rollingReturns(nav, w, STEP);
    if (fund.dates.length < 2) {
      rolling[w] = null;
      continue;
    }
    const own = new Map(fund.dates.map((d, i) => [d, fund.values[i]]));
    const b = rollingReturns(benchmark, w, STEP);
    const middle = new Map(medianRolling(meta.category, w, STEP).dates.map((d, i) => [d, medianRolling(meta.category, w, STEP).values[i]]));
    rolling[w] = {
      fund: trimSeries(fund),
      benchmark: trimSeries(b),
      median: trimSeries({ dates: fund.dates, values: fund.dates.map((d) => middle.get(d)!) }),
      compared: b.dates.length,
      beat: b.dates.length ? b.values.filter((v, i) => own.get(b.dates[i])! > v).length / b.dates.length : null,
    };
  }

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    fallNav: { peak: nav.values[nav.dates.indexOf(fall.peak)], trough: nav.values[nav.dates.indexOf(fall.trough)] },
    rolling,
    drawdown: lightFall(fall),
    benchmarkDrawdown: lightFall(drawdown(benchmark)),
    capture: capture(nav, benchmark),
    ter,
  };
}
