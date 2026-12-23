import type { DriverPeriod, DriversData } from "@/lib/data/tabs/drivers";
import type { FlowsData } from "@/lib/data/tabs/flows";
import type { Compared, HoldingRow, PortfolioData } from "@/lib/data/tabs/portfolio";
import type { Quarter } from "@/types";
import { crore, num, pct, points, quarter } from "@/lib/format";
import { count, list, say, share } from "./words";

type Detail = NonNullable<PortfolioData["detail"]>;
const whole = (v: number) => pct(v, 0);
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
const size = (v: number, dp = 1) => pct(Math.abs(v), dp);

export function topHoldingsReview(d: Detail): string[] {
  const [first] = d.top;
  const even = 1 / d.count;
  const absent = d.activeShare === null ? [] : d.top.filter((h) => h.benchmark === 0);
  return say(
    `The largest holding, ${first.name}, is ${pct(first.weight)} of the fund. If it fell 20% on its own, the fund would lose about ${pct(first.weight * 0.2)}.`,
    `The ten largest hold ${pct(d.top10)} of the money, and ${d.count} holdings share the whole. ${d.top10 > 0.5 ? "That is concentrated: a few companies decide the result." : d.top10 < 0.3 ? "That is spread widely, so no single company matters much." : `An even split would give each about ${pct(even)}.`}`,
    absent.length > 0 && `${absent.length} of the companies listed ${absent.length === 1 ? "is" : "are"} not in the index at all${absent.length <= 3 ? `: ${list(absent.map((h) => h.name))}` : ""}.`,
  );
}

export function mixReview({ mix }: Detail): string[] {
  return say(
    mix.cash < 0 ? "Cash is slightly below zero, which only means some purchases were still to be paid for that day."
      : mix.cash > 0.08 ? `${pct(mix.cash)} in cash is a lot for a share fund. It softens a fall and holds back a rise, and may just be new money waiting to be invested.`
      : mix.cash > 0.03 ? `${pct(mix.cash)} in cash is an ordinary amount, kept to pay investors who leave.`
      : `Only ${pct(mix.cash)} is in cash, so the fund is almost fully invested and moves fully with its shares.`,
    mix.other > 0.05 && `${pct(mix.other)} is in foreign shares, trusts or other funds, so part of its return does not follow the Indian market.`,
    mix.debt > 0.02 && `${pct(mix.debt)} is in bonds, which move much less than shares.`,
    "This is a single month-end. The mix can change the next day.",
  );
}

const SIZES = { large: "large", mid: "mid-sized", small: "small" };

export function sizeReview(d: Detail, indexName: string): string[] {
  const indexed = d.caps.some((c) => c.benchmark > 0);
  const main = d.caps.reduce((a, c) => (c.fund > a.fund ? c : a));
  const lean = d.caps.reduce((a, c) => (Math.abs(c.fund - c.benchmark) > Math.abs(a.fund - a.benchmark) ? c : a));
  const gap = lean.fund - lean.benchmark;
  return say(
    main.fund > 0 && `${main.fund > 0.5 ? "Most" : "The largest part"} of its money, ${whole(main.fund)}, is in ${SIZES[main.size]} companies.`,
    indexed && (Math.abs(gap) < 0.05 ? `The mix is close to that of the ${indexName}, so company size explains little of the difference between them.` : `It holds ${num(Math.abs(gap) * 100, 0)} points ${gap > 0 ? "more" : "less"} in ${SIZES[lean.size]} companies than the ${indexName}. When those companies do well or badly, expect the fund to part from its index.`),
    d.caps[2].fund > 0.3 && "Small companies are also harder to sell in a falling market, which matters if many investors leave at once.",
  );
}

export function betsReview(bets: HoldingRow[], activeShare: number | null, indexName: string): string[] {
  const missing = bets.filter((b) => b.weight === 0);
  const extra = bets.filter((b) => b.benchmark === 0);
  return say(
    activeShare !== null && `${whole(activeShare)} of the portfolio differs from the ${indexName}. ${activeShare >= 0.6 ? "That is a clearly active fund, able to do much better or much worse." : activeShare >= 0.4 ? "That is moderately active." : "That is close to the index, so it can only differ a little, after charging an active fund’s cost."}`,
    extra.length > 0 && `Among the biggest differences, ${count(extra.length, "company", "companies")} ${extra.length === 1 ? "is" : "are"} outside the index${extra.length <= 3 ? `: ${list(extra.map((b) => b.name))}` : ""}.`,
    missing.length > 0 && `It owns nothing at all in ${list(missing.map((b) => b.name))}. If ${missing.length === 1 ? "it rises" : "they rise"} sharply, that alone would hold the fund back against its index.`,
  );
}

export function sectorsReview(sectors: Compared[]): string[] {
  const by = [...sectors].sort((a, b) => b.fund - a.fund);
  const three = by.slice(0, 3);
  const none = sectors.filter((s) => s.fund < 0.0005 && s.benchmark > 0.02);
  const apart = sectors.reduce((t, s) => t + Math.abs(s.fund - s.benchmark), 0) / 2;
  return say(
    `${list(three.map((s) => s.name))} together hold ${whole(three.reduce((t, s) => t + s.fund, 0))} of the fund.`,
    `Adding up every gap, ${whole(apart)} of the money is placed in different sectors from the index. ${apart < 0.15 ? "Its difference comes more from which companies it picks than from which sectors." : "So its sector choices matter, not only its companies."}`,
    none.length > 0 && `It holds nothing in ${list(none.map((s) => lower(s.name)))}.`,
  );
}

export function similarReview(similar: Detail["similar"]): string[] {
  const high = similar.filter((s) => s.shared > 0.5);
  const [top, last] = [similar[0], similar.at(-1)!];
  return say(
    high.length ? `${count(high.length, "fund")} here ${high.length === 1 ? "shares" : "share"} more than half of this portfolio, so holding ${high.length === 1 ? "it" : "any of them"} alongside would mostly repeat the same companies.` : "None of these shares more than half of this portfolio, so each would add some different companies.",
    `With ${top.name}, out of every ₹100 in each fund, about ₹${Math.round(top.shared * 100)} is in the same companies.`,
    similar.length > 2 && `The least alike of those listed is ${last.name}, at ${whole(last.shared)}. Funds with different companies can still rise and fall together.`,
  );
}

export function bridgeReview(p: DriverPeriod): string[] {
  const same = Math.sign(p.alpha) === Math.sign(p.marketRisk);
  const small = Math.abs(p.alpha) < 0.01;
  return say(
    Math.abs(p.beta - 1) < 0.05 ? "It moved almost exactly in step with its index, so market risk explains little of the gap." : `It moved ${whole(Math.abs(p.beta - 1))} ${p.beta < 1 ? "less" : "more"} than its index. With the index ${p.index > p.riskFree ? "earning more" : "earning less"} than a safe deposit, that ${p.marketRisk >= 0 ? "added" : "cost"} ${num(Math.abs(p.marketRisk) * 100, 1)} points a year.`,
    small ? "What is left over is under one point a year, too small to call skill or lack of it." : `The rest, ${points(p.alpha)} a year, came from its choices and its cost.${same ? "" : " The two parts pulled in opposite directions."}`,
    p.months <= 12 ? "One year is far too short to judge a manager." : p.months <= 36 ? "Three years is still short: luck can easily produce a gap this size." : "Five years is a fairer test, though luck still plays a part.",
  );
}

export function styleReview(f: NonNullable<DriversData["factors"]>, rows: { name: string; beta: number; clear: boolean; more: string; less: string }[]): string[] {
  const clear = rows.filter((r) => r.clear).sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta));
  const unsure = rows.length - clear.length;
  const own = 1 - f.explained;
  return say(
    clear.length > 0 && `Its strongest lean is towards ${clear[0].beta > 0 ? clear[0].more : clear[0].less}. When those shares are in favour, the fund is likely to look good, and the reverse.`,
    clear.length > 0 && unsure > 0 && `${count(unsure, "other lean")} ${unsure === 1 ? "is" : "are"} too weak to be sure of.`,
    own < 0.1 ? `Only ${whole(own)} of its monthly moves are its own. The rest can be explained by the market and these traits.` : `${whole(own)} of its monthly moves are not explained by the market or these traits, and come from its own choices.`,
    "The leans are worked out from returns, not from its list of holdings, and can change.",
  );
}

export function assetsReview(quarters: Quarter[]): string[] {
  const now = quarters.at(-1)!;
  const peak = quarters.reduce((a, q) => (q.aum > a.aum ? q : a));
  const times = now.aum / quarters[0].aum;
  return say(
    times >= 1.5 ? `It is ${num(times, 1)} times the size it was in ${quarter(quarters[0].end)}.` : times < 0.8 && `It is ${size(1 - times, 0)} smaller than in ${quarter(quarters[0].end)}.`,
    peak === now ? "This is the largest it has been." : `It was largest in ${quarter(peak.end)}, at ${crore(peak.aum)}, and is ${size(now.aum / peak.aum - 1, 0)} smaller now.`,
    now.aum < 500 ? "A small fund can be affected when a few large investors leave." : now.aum > 30_000 ? "A fund this large can find it harder to buy and sell smaller companies without moving their price." : "Size alone says little about how well a fund is run.",
  );
}

export function flowReview(quarters: Quarter[]): string[] {
  const known = quarters.filter((q) => q.flow !== null) as (Quarter & { flow: number })[];
  if (known.length < 2) return ["Too few quarters are known to describe a pattern."];
  const most = known.reduce((a, q) => (q.flow > a.flow ? q : a));
  const least = known.reduce((a, q) => (q.flow < a.flow ? q : a));
  const last = known.at(-1)!;
  let run = 1;
  while (run < known.length && Math.sign(known[known.length - 1 - run].flow) === Math.sign(last.flow)) run++;
  const scale = Math.abs(last.flow) / last.aum;
  return say(
    most.flow > 0 && `The most money came in during ${quarter(most.end)}, about ${crore(most.flow)}.`,
    least.flow < 0 && `The most left in ${quarter(least.end)}, about ${crore(-least.flow)}.`,
    run > 1 && `More money has ${last.flow >= 0 ? "come in than left" : "left than come in"} for ${run} quarters in a row.`,
    `The latest quarter’s flow was ${pct(scale)} of the fund’s size${scale > 0.1 ? ", which is large" : ""}. Investors often arrive after good returns, so money coming in is not a sign of quality.`,
  );
}

export function changeReview(years: FlowsData["years"]): string[] {
  const known = years.filter((y) => y.flow !== null && y.market !== null) as { label: string; flow: number; market: number; opening: number }[];
  if (!known.length) return [];
  const led = share(known, (y) => Math.abs(y.flow) > Math.abs(y.market));
  const against = known.filter((y) => y.flow > 0 && y.market < 0).map((y) => y.label);
  const left = known.filter((y) => y.flow < 0 && y.market > 0).map((y) => y.label);
  return say(
    known.length > 1 && (led > 0.5 ? `Investors’ money changed its size more than the market did in ${Math.round(led * known.length)} of ${known.length} years.` : `The market changed its size at least as much as investors did in ${Math.round((1 - led) * known.length)} of ${known.length} years.`),
    against.length > 0 && `Investors kept adding money while the market pulled it down in ${list(against, 4)}.`,
    left.length > 0 && `In ${list(left, 4)} the market lifted the fund while investors took money out.`,
    "Growth from new money does not add to anyone’s return. Only the market part does.",
  );
}
