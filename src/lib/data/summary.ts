import "server-only";
import { categoryById } from "@/config/universe";
import type { FundTab } from "@/config/navigation";
import { crore, day, duration, num, pct, points, quarter, rupees, signedCrore } from "@/lib/format";
import { getFund } from "./load";
import { overviewData } from "./overview";
import { driversData } from "./tabs/drivers";
import { flowsData } from "./tabs/flows";
import { peersData } from "./tabs/peers";
import { performanceData } from "./tabs/performance";
import { portfolioData } from "./tabs/portfolio";
import { riskData } from "./tabs/risk";
import { categoryView, type BoardCell } from "./views";

/**
 * The main figures of a tab as sentences and a small table. They are part of
 * the page itself, so they can be read before, or without, the charts.
 */
export interface Summary {
  heading: string;
  text: string[];
  table: { head: string[]; rows: string[][] } | null;
}

const LONG: Record<string, string> = { "1M": "one month", "3M": "three months", "6M": "six months", "1Y": "one year", "2Y": "two years", "3Y": "three years", "5Y": "five years", "7Y": "seven years", "10Y": "ten years" };
const orNone = (v: number | null | undefined, format: (v: number) => string) => (v === null || v === undefined ? "Not available" : format(v));
const some = (lines: (string | false | null | undefined)[]) => lines.filter((x): x is string => !!x);

/** The longest of three years, one year and less that the fund has been ranked over. */
function mainRank(id: string): { period: string; cell: BoardCell; benchmark: number | null } | null {
  const view = categoryView(getFund(id).meta.category);
  const { cells } = view.rows.find((r) => r.fund.id === id)!;
  for (const p of ["3Y", "1Y", "6M", "3M", "1M"] as const) if (cells[p]) return { period: p, cell: cells[p], benchmark: view.periods[p].benchmark };
  return null;
}

const returned = (r: NonNullable<ReturnType<typeof mainRank>>) => `${pct(r.cell.value)}${r.period === "3Y" ? " a year" : ""} over the last ${LONG[r.period]}`;

const TABS: Record<FundTab, (id: string) => Omit<Summary, "heading">> = {
  overview(id) {
    const { meta, drawdown: fall, benchmarkName } = overviewData(id);
    const { quarters } = getFund(id);
    const category = categoryById(meta.category).name;
    const main = mainRank(id);
    const view = categoryView(meta.category);
    const { cells } = view.rows.find((r) => r.fund.id === id)!;
    const rows = (["1Y", "3Y", "5Y", "10Y"] as const).flatMap((p) => {
      const c = cells[p];
      return c ? [[p === "1Y" ? "1 year" : `${p.slice(0, -1)} years, a year`, pct(c.value), orNone(view.periods[p].benchmark, pct), `${c.rank} of ${c.count}`]] : [];
    });
    return {
      text: some([
        main && `${meta.name} returned ${returned(main)}${main.benchmark === null ? "" : `, against ${pct(main.benchmark)} for the ${benchmarkName}`}. That ranks it ${main.cell.rank} of ${main.cell.count} ${category} funds.`,
        fall.max < 0 && `Its deepest fall was ${pct(-fall.max)}, from ${day(fall.peak)} to ${day(fall.trough)}. ${fall.recovered ? `It took ${duration(fall.daysToRecover!)} to get back to its earlier high.` : "It has not yet returned to its earlier high."}`,
        meta.ter !== null && `The direct plan costs ${num(meta.ter)}% a year${meta.aum === null ? "" : `, and the fund managed ${crore(meta.aum)} on average${quarters.length ? ` in ${quarter(quarters.at(-1)!.end)}` : ""}`}.`,
        meta.riskometer && `Its official risk level is ${meta.riskometer}.`,
      ]),
      table: rows.length ? { head: ["Period", "Fund", benchmarkName, `Rank in ${category}`], rows } : null,
    };
  },
  performance(id) {
    const { meta, years, losing, beaten, benchmarkName } = performanceData(id);
    const full = years.filter((y) => !y.partial);
    const best = [...full].sort((a, b) => b.fund - a.fund);
    const main = mainRank(id);
    return {
      text: some([
        main && `${meta.name} returned ${returned(main)}.`,
        full.length > 1 && `Its best full year was ${best[0].year}, at ${pct(best[0].fund)}, and its weakest was ${best.at(-1)!.year}, at ${pct(best.at(-1)!.fund)}.`,
        `${pct(losing, 0)} of its months ended lower than they began${beaten === null ? "" : `, and it trailed the ${benchmarkName} in ${pct(beaten, 0)} of months`}.`,
      ]),
      table: { head: ["Year", "Fund", benchmarkName, "Middle fund in category"], rows: [...years].reverse().slice(0, 8).map((y) => [y.partial ? `${y.year} so far` : String(y.year), pct(y.fund), orNone(y.benchmark, pct), pct(y.median)]) },
    };
  },
  risk(id) {
    const { meta, now, falls, tail, benchmarkName } = riskData(id);
    const own = now?.funds.find((f) => f.id === id);
    return {
      text: some([
        own && now && `Over the last ${now.months} full months, the returns of ${meta.name} had a volatility of ${pct(own.volatility)} a year, against ${pct(now.benchmark.volatility)} for the ${benchmarkName}. Its beta is ${num(own.beta)} and its Sharpe ratio is ${num(own.sharpe)}.`,
        falls[0] && `Its deepest fall was ${pct(Math.abs(falls[0].depth))}, starting on ${day(falls[0].peak)}.`,
        `On its worst day it lost ${pct(Math.abs(Math.min(0, tail.day.worst[0].value)))}.`,
        meta.riskometer && `Its official risk level is ${meta.riskometer}.`,
      ]),
      table: falls.length ? { head: ["Fall began", "Lowest point", "Depth", "Time to recover"], rows: falls.map((f) => [day(f.peak), day(f.trough), pct(Math.abs(f.depth)), f.daysUp === null ? "Not yet" : duration(f.daysUp)]) } : null,
    };
  },
  peers(id) {
    const { meta, periods, history } = peersData(id);
    const category = categoryById(meta.category).name;
    const main = mainRank(id);
    const long = history["36"];
    const top = long && (long.quartiles[1] + long.quartiles[2]) / long.dates.length;
    const ranked = periods.filter((p) => p.now);
    return {
      text: some([
        main && `${meta.name} ranks ${main.cell.rank} of ${main.cell.count} ${category} funds over ${LONG[main.period]}. The gap to the middle fund is ${points(main.cell.gapToMedian)}.`,
        long && top !== null && `Ranked by three-year return at each of the last ${long.dates.length} month-ends, it was in the better half of its category ${pct(top, 0)} of the time.`,
      ]),
      table: ranked.length ? { head: ["Period", "Return", "Rank", "Quarter of the category"], rows: ranked.map((p) => [LONG[p.id].replace(/^./, (x) => x.toUpperCase()), pct(p.now!.value), `${p.now!.rank} of ${p.now!.count}`, `Q${p.now!.quartile}`]) } : null,
    };
  },
  portfolio(id) {
    const { meta, detail, incomplete, benchmarkName } = portfolioData(id);
    if (!detail) return { text: [incomplete === null ? `The holdings of ${meta.name} are not in our data yet.` : `The list we have of what ${meta.name} holds is incomplete, so it is not shown.`], table: null };
    const size = (s: string) => pct(detail.caps.find((c) => c.size === s)!.fund);
    return {
      text: some([
        `On ${day(detail.asOf)}, ${meta.name} had ${detail.count} holdings, with ${pct(detail.top10)} of its money in the ten largest.`,
        `Large companies made up ${size("large")} of the fund, mid-sized companies ${size("mid")} and small companies ${size("small")}.`,
        detail.activeShare !== null && `Its active share is ${pct(detail.activeShare, 0)}: that much of the portfolio differs from the ${benchmarkName}.`,
      ]),
      table: { head: ["Largest holdings", "In the fund", `In the ${benchmarkName}`], rows: detail.top.slice(0, 10).map((h) => [h.name, pct(h.weight), pct(h.benchmark)]) },
    };
  },
  drivers(id) {
    const { meta, periods, benchmarkName } = driversData(id);
    const known = Object.values(periods).filter((p) => p !== null);
    const main = periods["36"] ?? known.at(-1);
    if (!main) return { text: [`${meta.name} and its index have less than a year of history in common, so its return cannot be split yet.`], table: null };
    return {
      text: [
        `Over ${main.months} months, ${meta.name} returned ${pct(main.fund)} a year and the ${benchmarkName} ${pct(main.index)}.`,
        `Of that gap, ${points(main.marketRisk)} came from taking more or less market risk than the index, and ${points(main.alpha)} from everything else, such as the shares picked, cash and cost.`,
      ],
      table: { head: ["Months", "Fund, a year", `${benchmarkName}, a year`, "From market risk", "From the rest"], rows: known.map((p) => [String(p.months), pct(p.fund), pct(p.index), points(p.marketRisk), points(p.alpha)]) },
    };
  },
  flows(id) {
    const { meta, quarters, years, costs } = flowsData(id);
    const last = quarters.at(-1);
    const place = costs.findIndex((c) => c.id === id) + 1;
    return {
      text: some([
        last && `${meta.name} managed ${crore(last.aum)} on average in ${quarter(last.end)}.`,
        last && last.flow !== null && `We estimate that investors ${last.flow < 0 ? "took out" : "added"} ${crore(Math.abs(last.flow))} in that quarter, after money going the other way.`,
        meta.ter !== null && place > 0 && `The direct plan costs ${num(meta.ter)}% a year, or about ${rupees(meta.ter * 1000)} on ₹1,00,000. That makes it number ${place} of ${costs.length} in its category, counting from the cheapest.`,
      ]),
      table: years.length ? { head: ["Year", "Assets at the start", "Net money in, estimated", "Market movement", "Assets at the end"], rows: [...years].reverse().slice(0, 6).map((y) => [y.label, crore(y.opening), orNone(y.flow, signedCrore), orNone(y.market, signedCrore), crore(y.closing)]) } : null,
    };
  },
};

const HEADING: Record<FundTab, string> = {
  overview: "in short", performance: "returns in short", risk: "risk in short", peers: "rank in short",
  portfolio: "holdings in short", drivers: "return drivers in short", flows: "size and cost in short",
};

const cache = new Map<string, Summary>();
export function fundSummary(id: string, tab: FundTab): Summary {
  const key = `${id}/${tab}`;
  if (!cache.has(key)) cache.set(key, { heading: `${getFund(id).meta.name}: ${HEADING[tab]}`, ...TABS[tab](id) });
  return cache.get(key)!;
}
