import "server-only";
import { rankPeers, type Quartile } from "@/lib/calculations/peers";
import { monthEndIndexes } from "@/lib/calculations/dates";
import { PERIODS, periodReturn, type PeriodId } from "@/lib/calculations/returns";
import type { CategoryId, FundMeta } from "@/types";
import { fundsIn, getFund, getMarket, navSeries } from "../load";
import { categoryView, type BoardCell, type RiskPoint } from "../views";
import { categoryYears } from "./performance";

export interface RankHistory {
  dates: string[];
  /** Rank ÷ funds ranked, so quarters of the scale match the quartile rule. */
  position: number[];
  rank: number[];
  count: number[];
  quartiles: Record<Quartile, number>;
}
export interface PeersData {
  meta: FundMeta;
  history: Record<"12" | "36" | "60", RankHistory | null>;
  years: { labels: string[]; rows: { id: string; name: string; cells: ({ value: number; rank: number; quartile: Quartile } | null)[]; topHalf: number; counted: number }[] };
  periods: { id: PeriodId; now: BoardCell | null; before: { rank: number; count: number; quartile: Quartile } | null }[];
  risk: RiskPoint[];
  previousMonth: string;
}

type Ranks = Map<string, { rank: number; count: number; quartile: Quartile }>;
const cache = new Map<string, { date: string; ranks: Ranks }[]>();

/** Ranks of the whole category at every month-end. */
function rankTimeline(category: CategoryId, months: number) {
  const key = `${category}-${months}`;
  if (!cache.has(key)) {
    const dates = getMarket().dates;
    const funds = fundsIn(category).map((f) => ({ id: f.id, nav: navSeries(f.id) }));
    cache.set(key, monthEndIndexes(dates).map((i) => {
      const back = dates.length - 1 - i;
      const values = funds.map(({ nav }) => {
        const end = nav.dates.length - 1 - back;
        return end < 0 ? null : (periodReturn(nav, months, end)?.value ?? null);
      });
      const ranks: Ranks = new Map();
      rankPeers(values).forEach((r, k) => r && ranks.set(funds[k].id, { rank: r.rank, count: r.count, quartile: r.quartile }));
      return { date: dates[i], ranks };
    }));
  }
  return cache.get(key)!;
}

function history(id: string, category: CategoryId, months: number): RankHistory | null {
  const out: RankHistory = { dates: [], position: [], rank: [], count: [], quartiles: { 1: 0, 2: 0, 3: 0, 4: 0 } };
  for (const { date, ranks } of rankTimeline(category, months)) {
    const r = ranks.get(id);
    if (!r || r.count < 2) continue;
    out.dates.push(date);
    out.rank.push(r.rank);
    out.count.push(r.count);
    out.position.push(Number((r.rank / r.count).toFixed(4)));
    out.quartiles[r.quartile]++;
  }
  return out.dates.length < 2 ? null : out;
}

export function peersData(id: string): PeersData {
  const { meta } = getFund(id);
  const { category } = meta;
  const view = categoryView(category);
  const funds = fundsIn(category);
  const all = categoryYears(category);
  const years = all.reduce((a, b) => (b.length > a.length ? b : a));

  const ranked = years.map(({ year }) => {
    const values = all.map((y) => y.find((x) => x.year === year)?.value ?? null);
    return rankPeers(values).map((r, i) => r && { value: values[i]!, rank: r.rank, quartile: r.quartile });
  });
  const rows = funds.map((f, i) => {
    const cells = ranked.map((year) => year[i]);
    const counted = cells.filter((c, k) => c && !years[k].partial);
    return { id: f.id, name: f.name, cells, topHalf: counted.filter((c) => c!.quartile <= 2).length, counted: counted.length };
  });
  rows.sort((a, b) => b.topHalf / Math.max(1, b.counted) - a.topHalf / Math.max(1, a.counted));

  const cells = view.rows.find((r) => r.fund.id === id)!.cells;
  const ends = getMarket().monthEnds;
  return {
    meta,
    history: { "12": history(id, category, 12), "36": history(id, category, 36), "60": history(id, category, 60) },
    years: { labels: years.map((y) => (y.partial ? `${y.year} so far` : String(y.year))), rows },
    periods: PERIODS.map((p) => ({ id: p.id, now: cells[p.id], before: rankTimeline(category, p.months).at(-2)!.ranks.get(id) ?? null })),
    risk: view.risk,
    previousMonth: ends[ends.length - 2],
  };
}
