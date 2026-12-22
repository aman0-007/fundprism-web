import "server-only";
import { categoryById } from "@/config/universe";
import { daysBetween, indexOnOrBefore } from "@/lib/calculations/dates";
import { median } from "@/lib/calculations/peers";
import { rollingReturns } from "@/lib/calculations/returns";
import { capture, drawdown, type Capture, type Drawdown } from "@/lib/calculations/risk";
import type { FundMeta, Series } from "@/types";
import { benchmarkSeries, fundsIn, getFund, navSeries } from "./load";
import { trimSeries } from "./monthly";
import { categoryView, medianRolling, peerReturns, type BoardCell, type PeerReturns, type RiskPoint } from "./views";

const WINDOWS = [12, 36, 60] as const;
const STEP = 5; // one rolling window a week

export interface RollingSet {
  fund: Series;
  benchmark: Series;
  median: Series;
  /** Share of windows in which the fund beat its benchmark. */
  beat: number;
}
export interface OverviewData {
  meta: FundMeta;
  benchmarkName: string;
  peers: PeerReturns;
  /** NAV on the days the deepest fall started and ended. */
  fallNav: { peak: number; trough: number };
  threeYear: BoardCell | null;
  oneYear: BoardCell;
  rolling: Record<string, RollingSet | null>;
  drawdown: Drawdown;
  benchmarkDrawdown: Drawdown;
  risk: RiskPoint[];
  capture: Capture | null;
  ter: Series;
  terMedian: Series;
  tenure: { years: number; from: string; fund: number; benchmark: number; annual: boolean };
}

const from = (s: Series, start: string): Series => {
  const i = Math.max(0, indexOnOrBefore(s.dates, start));
  return { dates: s.dates.slice(i), values: s.values.slice(i) };
};

const light = (d: Drawdown): Drawdown => ({ ...d, series: trimSeries(d.series, 4) });

export function overviewData(id: string): OverviewData {
  const { meta, months } = getFund(id);
  const nav = navSeries(id);
  const benchmark = from(benchmarkSeries(meta.category), nav.dates[0]);
  const view = categoryView(meta.category);
  const cells = view.rows.find((r) => r.fund.id === id)!.cells;

  const fall = drawdown(nav);

  const rolling: OverviewData["rolling"] = {};
  for (const w of WINDOWS) {
    const fund = rollingReturns(nav, w, STEP);
    if (fund.dates.length < 2) {
      rolling[w] = null;
      continue;
    }
    const onSameDates = (s: Series): Series => {
      const byDate = new Map(s.dates.map((d, i) => [d, s.values[i]]));
      return trimSeries({ dates: fund.dates, values: fund.dates.map((d) => byDate.get(d)!) });
    };
    const b = onSameDates(rollingReturns(benchmark, w, STEP));
    rolling[w] = {
      fund: trimSeries(fund),
      benchmark: b,
      median: onSameDates(medianRolling(meta.category, w, STEP)),
      beat: fund.values.filter((v, i) => v > b.values[i]).length / fund.values.length,
    };
  }

  const peers = fundsIn(meta.category).map((f) => getFund(f.id).months);
  const terMedian = months.map((m) => {
    const values = peers.flatMap((p) => {
      const first = p[0].month;
      if (first > m.month) return [];
      return p[p.length - 1 - (months.length - 1 - months.indexOf(m))].ter;
    });
    return median(values);
  });

  const start = meta.managerSince < nav.dates[0] ? nav.dates[0] : meta.managerSince;
  const days = daysBetween(start, nav.dates[nav.dates.length - 1]);
  const years = days / 365.25;
  const annual = years > 1;
  const growth = (s: Series) => {
    const g = s.values[s.values.length - 1] / s.values[Math.max(0, indexOnOrBefore(s.dates, start))];
    return (annual ? g ** (1 / years) : g) - 1;
  };

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    peers: peerReturns(meta.category),
    fallNav: { peak: nav.values[nav.dates.indexOf(fall.peak)], trough: nav.values[nav.dates.indexOf(fall.trough)] },
    threeYear: cells["3Y"],
    oneYear: cells["1Y"]!,
    rolling,
    drawdown: light(fall),
    benchmarkDrawdown: light(drawdown(benchmark)),
    risk: view.risk,
    capture: capture(nav, benchmark),
    ter: { dates: months.map((m) => m.month), values: months.map((m) => m.ter) },
    terMedian: { dates: months.map((m) => m.month), values: terMedian },
    tenure: { years, from: start, fund: growth(nav), benchmark: growth(benchmark), annual },
  };
}
