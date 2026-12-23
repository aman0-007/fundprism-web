import type { Capture, Drawdown } from "@/lib/calculations/risk";
import type { RollingSet } from "@/lib/data/overview";
import type { CategoryView } from "@/lib/data/views";
import { day, monthYear, num, pct, rupees } from "@/lib/format";
import type { FundData, FundMeta, Series } from "@/types";
import { better, count, list, placeIn, say, share } from "./words";

/**
 * Prism reviews: what stands out in a chart, in plain words. They are written
 * by rules from the figures on the page, so they cannot state a number that is
 * not there. They compare and explain; they never suggest buying or selling.
 */

const whole = (v: number) => pct(v, 0);
/** Never rounds up to "100%" for a share of past readings. */
const most = (v: number) => (v > 0.99 ? "more than 99%" : whole(v));
const size = (v: number, dp = 1) => pct(Math.abs(v), dp);
/** Readings this close are called the same. */
const SAME = 0.0005;

export function rollingReview(set: RollingSet, months: number): string[] {
  const { dates, values } = set.fund;
  const years = months === 12 ? "one year" : `${months / 12} years`;
  const a = months === 12 ? "" : " a year";
  const low = Math.min(...values);
  const high = Math.max(...values);
  const lost = share(values, (v) => v < 0);
  const ahead = share(values, (v, i) => v > set.median.values[i]);
  const now = values.at(-1)!;
  const above = share(values, (v) => v < now);
  const since = monthYear(dates[0]);
  return say(
    `Depending on when they started, someone who held for ${years} got anywhere from ${pct(low)} to ${pct(high)}${a}.`,
    lost === 0 ? `No ${months === 12 ? "one-year" : `${months / 12}-year`} stretch ended in a loss.` : `${lost < 0.01 ? "Fewer than 1%" : whole(lost)} of those stretches ended in a loss. The worst ended on ${day(dates[values.indexOf(low)])}.`,
    ahead < 0.005 ? "It was never ahead of the middle fund in its category." : `It was ahead of the middle fund in its category ${ahead > 0.995 ? "every time" : `${whole(ahead)} of the time`}.`,
    values.length < 52
      ? `These readings only go back to ${since}, so they cover one kind of market.`
      : above > 0.75 ? `The latest reading, ${pct(now)}, is above ${most(above)} of its past ones, so recent holders did better than usual.`
      : above < 0.25 && `The latest reading, ${pct(now)}, is below ${most(1 - above)} of its past ones, so recent holders did worse than usual.`,
  );
}

export function riskometerReview(meta: FundMeta, category: CategoryView, categoryName: string): string[] {
  const known = category.rows.map((r) => r.fund).filter((f) => f.riskometer);
  const same = known.filter((f) => f.riskometer === meta.riskometer).length;
  const own = category.risk.find((p) => p.id === meta.id);
  const calm = own && placeIn(category.risk.map((p) => p.vol), own.vol, true);
  return say(
    same === known.length
      ? `All ${known.length} ${categoryName} funds with a level share this one, so it cannot tell them apart.`
      : `${same} of ${known.length} ${categoryName} funds are at this level${same > known.length / 2 ? ", so it says little about how they differ" : ", so this fund stands out from most of its category"}.`,
    calm && `Its actual swings say more: over three years, ${better(calm, "was calmer", "were calmer").replace("No", "no")}.`,
    "The level describes the kind of investment, not how well the fund is run. Fund houses review it every month.",
  );
}

export function drawdownReview(d: Drawdown, index: Series, benchmarkName: string): string[] {
  const { dates, values } = d.series;
  if (d.max > -SAME) return ["The fund has not yet fallen by a noticeable amount."];
  const deep = share(values, (v) => v < -0.1);
  // The index's own distance from its high on the fund's worst day, if it had prices when the fall began.
  const at = index.dates.length && index.dates[0] <= d.peak ? index.values[index.dates.findLastIndex((x) => x <= d.trough)] : null;
  const gap = at === null ? 0 : Math.abs(d.max) - Math.abs(at);
  const now = values.at(-1)!;
  return say(
    `After falling ${size(d.max)}, the fund ${d.recovered ? "had" : "has"} to rise ${size(1 / (1 + d.max) - 1)} from its lowest point just to get back to where it was.`,
    at !== null && (Math.abs(gap) < 0.01
      ? `On its worst day the ${benchmarkName} was down about as much, so the whole market was falling.`
      : `On that day the ${benchmarkName} was ${size(at)} below its own high, so the fund was hit ${gap > 0 ? "harder" : "less"}.`),
    deep > 0 ? `It has spent ${deep < 0.01 ? "under 1%" : whole(deep)} of its days more than 10% below an earlier high.` : "It has never been more than 10% below an earlier high.",
    dates.length > 0 && (now > -0.005 ? "It is now at or very near its highest point." : `It is now ${size(now)} below its highest point.`),
  );
}

export function riskReturnReview(category: CategoryView, id: string): string[] {
  const all = category.risk;
  const own = all.find((p) => p.id === id);
  if (!own || all.length < 2) return ["This fund is too new to be placed on the chart. It needs three years of history."];
  const ret = placeIn(all.map((p) => p.ret), own.ret);
  const calm = placeIn(all.map((p) => p.vol), own.vol, true);
  const sharpe = placeIn(all.map((p) => p.sharpe), own.sharpe);
  const both = all.filter((p) => p.ret > own.ret && p.vol < own.vol).sort((a, b) => b.sharpe - a.sharpe);
  const half = (r: { rank: number; count: number }) => r.rank <= r.count / 2;
  return say(
    `Of ${ret.count} funds, it ranks ${ret.rank} for return and ${calm.rank} for calmness.`,
    half(ret) && half(calm) ? "Being in the better half for both is uncommon, because more return usually comes with more risk."
      : half(ret) ? "That is the better half for return but not for risk: part of the extra return was paid for with bigger swings."
      : half(calm) ? "That is the better half for calmness but not for return."
      : "That is the weaker half for both.",
    both.length ? `${count(both.length, "fund")} did better on both counts${both.length > 2 ? ", including " : ": "}${list(both.slice(0, 2).map((p) => p.name))}.` : "No fund did better on both counts.",
    `Put together as a Sharpe ratio, it ranks ${sharpe.rank} of ${sharpe.count}.`,
  );
}

export function captureReview(c: Capture, months: number, category?: { view: CategoryView; id: string }): string[] {
  const balance = c.up - c.down;
  const peers = category?.view.captures ?? [];
  const own = peers.find((p) => p.id === category?.id);
  const place = own && placeIn(peers.map((p) => p.up - p.down), own.up - own.down);
  const style =
    c.up >= 1 && c.down <= 1 ? "It did better than the index in both directions, which is hard to keep up."
    : c.up < 1 && c.down < 1 ? (balance >= 0 ? "It moves less than the index both ways: it gives up some of the rise in return for a smaller fall." : "It moves less than the index both ways, but it gives up more of the rises than it saves in the falls.")
    : c.up >= 1 ? "It moves more than the index both ways: larger gains, but larger losses too."
    : "It took less of the rises and more of the falls, which is the weaker side on both counts.";
  return say(
    style,
    Math.abs(balance) >= 0.005 ? `The difference between the two is ${num(Math.abs(balance) * 100, 0)} points ${balance > 0 ? "in its favour" : "against it"}.` : "The two are almost equal.",
    place && `By that difference it ranks ${place.rank} of ${place.count} in its category.`,
    c.downMonths < 12 && `The index fell in only ${c.downMonths} of these ${months} months, so the second bar rests on little evidence.`,
  );
}

/** SEBI changed what the published figure includes from this month. */
const NEW_RULES = "2026-04";

export function costReview(meta: FundMeta, ter: FundData["ter"], category: CategoryView): string[] {
  const own = meta.ter!;
  const costs = category.rows.flatMap((r) => r.fund.ter ?? []);
  const middle = ter.median.at(-1);
  const place = placeIn(costs, own, true);
  const cell = category.rows.find((r) => r.fund.id === meta.id)?.cells["3Y"];
  const first = ter.dates.findIndex((d) => d >= NEW_RULES);
  const change = first < 0 ? 0 : ter.fund.at(-1)! - ter.fund[first];
  const extra = middle === null || middle === undefined ? 0 : own - middle;
  const dearer = extra > 0.005;
  return say(
    `On ₹1,00,000 the fund takes about ${rupees(own * 1000)} a year${Math.abs(extra) < 0.005 ? "" : `, ${rupees(Math.abs(extra) * 1000)} ${dearer ? "more" : "less"} than the middle fund in its category`}.`,
    `${better(place, "is cheaper", "are cheaper")}.`,
    cell && Math.abs(extra) >= 0.005 && `Over three years it returned ${cell.gapToMedian >= 0 ? "more" : "less"} than the middle fund after costs, so its ${dearer ? "higher" : "lower"} cost ${dearer === cell.gapToMedian >= 0 ? (dearer ? "did not hold it back" : "did not lift it above the rest") : (dearer ? "came without extra return" : "came with extra return")}.`,
    first >= 0 && ter.dates.length - first > 1 && Math.abs(change) >= 0.05 && `The charge has gone ${change > 0 ? "up" : "down"} by ${num(Math.abs(change))} points since ${monthYear(ter.dates[first])}.`,
  );
}

