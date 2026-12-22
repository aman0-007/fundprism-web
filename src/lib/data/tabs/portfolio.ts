import "server-only";
import { categoryById } from "@/config/universe";
import { mean, stdev } from "@/lib/calculations/risk";
import { median } from "@/lib/calculations/peers";
import type { FundMeta, Holding, Security } from "@/types";
import { fundsIn, getFund, getMarket } from "../load";
import { endWeights, trim } from "../monthly";

export interface Compared {
  name: string;
  fund: number;
  benchmark: number;
}
export interface HoldingRow {
  name: string;
  sector: string;
  weight: number;
  benchmark: number;
}
export interface PortfolioData {
  meta: FundMeta;
  benchmarkName: string;
  asOf: string;
  cash: number;
  count: number;
  top: HoldingRow[];
  activeShare: number;
  sectors: Compared[];
  trend: { dates: string[]; top10: number[]; cash: number[]; turnover: number[] };
  equity: EquityView | null;
  debt: DebtView | null;
}
export interface EquityView {
  caps: Compared[];
  /** Weight in each size × style box, as a share of the invested money. */
  box: { cap: string; style: string; fund: number; benchmark: number }[];
  drift: { dates: string[]; style: Record<"value" | "blend" | "growth", number[]>; size: Record<"large" | "mid" | "small", number[]> };
  factors: Compared[];
  valuation: { name: string; fund: number; benchmark: number; median: number }[];
}
export interface DebtView {
  ratings: Compared[];
  maturity: Compared[];
  issuers: HoldingRow[];
  curve: { name: string; duration: number; yield: number; weight: number; rating: string }[];
  governmentCurve: [number, number][];
  yield: { fund: number; benchmark: number };
  duration: { dates: string[]; fund: number[]; benchmark: number[]; now: number; benchmarkNow: number };
}

const sumBy = (h: Holding[], pick: (s: Security) => boolean) => {
  const all = getMarket().securities;
  return h.reduce((t, [i, w]) => (pick(all[i]) ? t + w : t), 0);
};
/** Weighted average over the invested part of the portfolio. */
const average = (h: Holding[], value: (i: number) => number) => h.reduce((t, [i, w]) => t + w * value(i), 0) / h.reduce((t, [, w]) => t + w, 0);
/** Portfolio P/E and P/B are averaged through earnings and book value. */
const ratio = (h: Holding[], key: "pe" | "pb") => 1 / average(h, (i) => 1 / getMarket().securities[i][key]!);

const compare = <T extends string>(names: readonly T[], fund: Holding[], bench: Holding[], is: (s: Security, n: T) => boolean, label: (n: T) => string = (n) => n): Compared[] =>
  names.map((n) => ({ name: label(n), fund: sumBy(fund, (s) => is(s, n)), benchmark: sumBy(bench, (s) => is(s, n)) }));

const CAPS = ["large", "mid", "small"] as const;
const STYLES = ["value", "blend", "growth"] as const;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

let scores: { name: string; z: number[] }[] | null = null;
/** How strongly each company shows each trait, in standard deviations. */
function factorScores() {
  if (scores) return scores;
  const m = getMarket();
  const ids = m.securities.flatMap((s, i) => (s.assetClass === "equity" ? [i] : []));
  const last = m.monthEnds.length;
  const z = (raw: number[]) => {
    const avg = mean(raw);
    const sd = stdev(raw);
    return raw.map((x) => Math.max(-3, Math.min(3, (x - avg) / sd)));
  };
  const of = (f: (i: number) => number) => z(ids.map(f));
  const cap = { large: 0, mid: 1, small: 2 };
  scores = [
    { name: "Value (cheap on earnings)", z: of((i) => -Math.log(m.securities[i].pe!)) },
    { name: "Momentum (rose most in 12 months)", z: of((i) => m.securityReturns[i].slice(last - 12).reduce((g, r) => g * (1 + r), 1)) },
    { name: "Quality (high return on equity)", z: of((i) => m.securities[i].pb! / m.securities[i].pe!) },
    { name: "Small size", z: of((i) => cap[m.securities[i].cap!]) },
    { name: "Low volatility", z: of((i) => -stdev(m.securityReturns[i].slice(last - 36))) },
  ];
  return scores;
}

export function portfolioData(id: string): PortfolioData {
  const { meta, months } = getFund(id);
  const m = getMarket();
  const total = m.monthEnds.length;
  const first = total - months.length;
  const last = total - 1;
  const now = endWeights(months[months.length - 1].holdings, last);
  const bench = endWeights(m.benchmarkWeights[meta.category][last], last).holdings;
  const inBench = new Map(bench);
  const inFund = new Map(now.holdings);
  const row = ([i, w]: Holding): HoldingRow => ({ name: m.securities[i].name, sector: m.securities[i].sector, weight: w, benchmark: inBench.get(i) ?? 0 });
  const over = months.map((x, k) => endWeights(x.holdings, first + k));
  const dates = months.map((x) => x.month);
  const names = [...new Set(m.securities.filter((s) => s.assetClass === meta.assetClass).map((s) => s.sector))];

  let equity: EquityView | null = null;
  let debt: DebtView | null = null;

  if (meta.assetClass === "equity") {
    const invested = (h: Holding[], is: (s: Security) => boolean) => Number((sumBy(h, is) / sumBy(h, () => true)).toFixed(4));
    const peerNow = fundsIn(meta.category).map((f) => endWeights(getFund(f.id).months.at(-1)!.holdings, last).holdings);
    equity = {
      caps: compare(CAPS, now.holdings, bench, (s, c) => s.cap === c, (c) => `${title(c)} companies`),
      box: CAPS.flatMap((cap) => STYLES.map((style) => {
        const is = (s: Security) => s.cap === cap && s.style === style;
        return { cap: title(cap), style: title(style), fund: invested(now.holdings, is), benchmark: invested(bench, is) };
      })),
      drift: {
        dates,
        style: Object.fromEntries(STYLES.map((x) => [x, over.map((o) => invested(o.holdings, (s) => s.style === x))])) as EquityView["drift"]["style"],
        size: Object.fromEntries(CAPS.map((x) => [x, over.map((o) => invested(o.holdings, (s) => s.cap === x))])) as EquityView["drift"]["size"],
      },
      factors: factorScores().map((f) => ({ name: f.name, fund: average(now.holdings, (i) => f.z[i]), benchmark: average(bench, (i) => f.z[i]) })),
      valuation: (["pe", "pb"] as const).map((k) => ({
        name: k === "pe" ? "Price ÷ earnings (P/E)" : "Price ÷ book value (P/B)",
        fund: ratio(now.holdings, k), benchmark: ratio(bench, k), median: median(peerNow.map((h) => ratio(h, k))),
      })),
    };
  } else {
    const dur = (i: number) => m.securities[i].duration!;
    const buckets = [["Under 1 year", 0, 1], ["1 to 3 years", 1, 3], ["3 to 5 years", 3, 5], ["Over 5 years", 5, 99]] as const;
    const within = (s: Security, name: string) => {
      const [, lo, hi] = buckets.find((x) => x[0] === name)!;
      return s.duration! >= lo && s.duration! < hi;
    };
    debt = {
      ratings: compare(["Sovereign", "AAA", "AA+", "AA"] as const, now.holdings, bench, (s, r) => s.rating === r, (r) => (r === "Sovereign" ? "Government" : r)),
      maturity: compare(buckets.map((x) => x[0]), now.holdings, bench, within),
      issuers: now.holdings.filter(([i]) => m.securities[i].sector !== "Government").slice(0, 10).map(row),
      curve: now.holdings.map(([i, w]) => ({ name: m.securities[i].name, duration: dur(i), yield: m.securities[i].yield! / 100, weight: w, rating: m.securities[i].rating! })),
      governmentCurve: m.securities.filter((s) => s.sector === "Government" && s.assetClass === "debt").map((s): [number, number] => [s.duration!, s.yield! / 100]).sort((a, b) => a[0] - b[0]),
      yield: { fund: average(now.holdings, (i) => m.securities[i].yield! / 100), benchmark: average(bench, (i) => m.securities[i].yield! / 100) },
      duration: {
        dates,
        fund: trim(over.map((o) => o.holdings.reduce((t, [i, w]) => t + w * dur(i), 0)), 3),
        benchmark: trim(months.map((_, k) => endWeights(m.benchmarkWeights[meta.category][first + k], first + k).holdings.reduce((t, [i, w]) => t + w * dur(i), 0)), 3),
        now: now.holdings.reduce((t, [i, w]) => t + w * dur(i), 0),
        benchmarkNow: bench.reduce((t, [i, w]) => t + w * dur(i), 0),
      },
    };
  }

  return {
    meta,
    benchmarkName: categoryById(meta.category).benchmarkName,
    asOf: m.asOf,
    cash: now.cash,
    count: now.holdings.length,
    top: now.holdings.slice(0, 10).map(row),
    activeShare: ([...new Set([...inBench.keys(), ...inFund.keys()])].reduce((t, i) => t + Math.abs((inFund.get(i) ?? 0) - (inBench.get(i) ?? 0)), 0) + now.cash) / 2,
    sectors: compare(names, now.holdings, bench, (s, n) => s.sector === n).sort((a, b) => b.fund - a.fund),
    trend: {
      dates,
      top10: trim(over.map((o) => o.holdings.slice(0, 10).reduce((t, [, w]) => t + w, 0)), 4),
      cash: trim(over.map((o) => o.cash), 4),
      turnover: months.map((x) => Number((x.turnover / 100).toFixed(4))),
    },
    equity,
    debt,
  };
}
