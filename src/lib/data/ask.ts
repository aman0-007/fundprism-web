import "server-only";
import type { AskFile, AskFund, Company } from "@/lib/ask/types";
import type { Series } from "@/types";
import { calendarYears } from "@/lib/calculations/performance";
import { lastMonths, PERIODS } from "@/lib/calculations/returns";
import { drawdown } from "@/lib/calculations/risk";
import { getFund, getFunds, getMarket, navSeries } from "./load";
import { fundMonthly, from, trim } from "./monthly";
import { categoryView } from "./views";

/** Six decimals, so that a figure rounded again on screen matches the rest of the site. */
const short = (v: number | null | undefined, dp = 6) => (v === null || v === undefined ? null : Number(v.toFixed(dp)));

/** The deepest fall in a series, as a positive fraction. */
const deepest = (s: Series) => short(Math.abs(drawdown(s).max))!;
const until = (s: Series, end: string): Series => {
  const dates = s.dates.filter((d) => d <= end);
  return { dates, values: s.values.slice(0, dates.length) };
};

/** Everything Ask Prism needs to answer without loading each fund. */
export function askFile(): AskFile {
  const list = getFunds();
  let openYear: string | null = null;
  const funds = list.map((f): AskFund => {
    const view = categoryView(f.category);
    const cells = view.rows.find((r) => r.fund.id === f.id)!.cells;
    const risk = view.risk.find((r) => r.id === f.id);
    const capture = view.captures.find((c) => c.id === f.id);
    const nav = navSeries(f.id);
    const years = calendarYears(nav);
    const last = years.at(-1);
    if (last?.partial) openYear = String(last.year);
    return {
      id: f.id, name: f.name, amcName: f.amcName, category: f.category, aum: f.aum, ter: f.ter,
      returns: Object.fromEntries(PERIODS.flatMap((p) => (cells[p.id] ? [[p.id, { value: short(cells[p.id]!.value)!, rank: cells[p.id]!.rank, count: cells[p.id]!.count }]] : []))),
      falls: Object.fromEntries(PERIODS.flatMap((p) => (cells[p.id] ? [[p.id, deepest(lastMonths(nav, p.months))]] : []))),
      years: Object.fromEntries(years.map((y) => [y.year, [short(y.value)!, deepest(from(until(nav, y.to), y.from))]])),
      vol: short(risk?.vol), sharpe: short(risk?.sharpe), up: short(capture?.up), down: short(capture?.down),
      monthly: trim(fundMonthly(f.id).values.slice(-36), 4),
      holds: getFund(f.id).portfolio !== null,
    };
  });
  const { securities } = getMarket();
  const held = new Map<number, [number, number][]>();
  list.forEach((f, i) => getFund(f.id).portfolio?.holdings.forEach(([s, w]) => {
    if (w > 0) held.set(s, [...(held.get(s) ?? []), [i, Number(w.toFixed(5))]]);
  }));
  const companies = [...held].map(([s, by]): Company => ({ name: securities[s].name, by: by.sort((a, b) => b[1] - a[1]) })).sort((a, b) => b.by.length - a.by.length);
  return { funds, companies, openYear };
}
