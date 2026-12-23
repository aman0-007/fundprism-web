import type { PeersData, RankHistory } from "@/lib/data/tabs/peers";
import { monthYear, num, pct } from "@/lib/format";
import { count, isLong, isYearly, list, mean, placeIn, say, times } from "./words";

const gapSize = (v: number) => `${num(Math.abs(v) * 100, 1)} points`;

export function rankReview(h: RankHistory): string[] {
  const quarter = (p: number) => Math.min(4, Math.ceil(p * 4));
  const best = h.position.indexOf(Math.min(...h.position));
  const worst = h.position.indexOf(Math.max(...h.position));
  let changes = 0;
  for (let i = 1; i < h.position.length; i++) if (quarter(h.position[i]) !== quarter(h.position[i - 1])) changes++;
  const at = (i: number) => `${h.rank[i]} of ${h.count[i]} in ${monthYear(h.dates[i])}`;
  const last = h.position.length - 1;
  const recent = h.position.length > 24 ? mean(h.position.slice(-12)) - mean(h.position.slice(0, -12)) : 0;
  return say(
    best !== worst && `Its best place was ${at(best)}, and its lowest ${at(worst)}.`,
    `It is now ${h.rank[last]} of ${h.count[last]}.`,
    last > 5 && (changes ? `It has moved to a different quarter of the table ${times(changes)} in ${h.dates.length} months${changes > h.dates.length / 6 ? ", so any single rank says little" : ""}.` : "It has stayed in the same quarter of the table throughout."),
    Math.abs(recent) > 0.15 && `Its last 12 readings are ${recent < 0 ? "better" : "weaker"} than its earlier average.`,
  );
}

export function yearTableReview(data: PeersData): string[] {
  const { labels, rows } = data.years;
  const own = rows.find((r) => r.id === data.meta.id)!;
  const cells = own.cells.flatMap((c, i) => (c ? [{ ...c, label: labels[i] }] : []));
  if (!cells.length) return ["The fund has not completed a calendar year yet."];
  const first = cells.filter((c) => c.quartile === 1).map((c) => c.label);
  const last = cells.filter((c) => c.quartile === 4).map((c) => c.label);
  const always = rows.filter((r) => r.counted >= 5 && r.topHalf === r.counted);
  // How often a top-quarter year was followed by another, across the whole category.
  let after = 0;
  let again = 0;
  for (const r of rows) r.cells.forEach((c, i) => { const next = r.cells[i + 1]; if (c?.quartile === 1 && next) { after++; if (next.quartile === 1) again++; } });
  return say(
    first.length ? `It was in the top quarter in ${list(first, 4)}.` : "It finished none of these years in the top quarter.",
    last.length ? `It was in the bottom quarter in ${list(last, 4)}.` : "It finished none of these years in the bottom quarter.",
    after >= 12 && `Across this category, a top-quarter year was followed by another in ${again / after <= 0.3 ? "only " : ""}${pct(again / after, 0)} of cases. Pure chance would give about 25%.`,
    rows.some((r) => r.counted >= 5) && !always.length && "No fund here with five or more full years finished every one of them in the top half.",
  );
}

export function gapReview(periods: PeersData["periods"]): string[] {
  const known = periods.flatMap((p) => (p.now ? [{ id: p.id, ...p.now }] : []));
  if (!known.length) return ["The fund is too new to compare yet."];
  const a = (id: string) => (isYearly(id) ? " a year" : "");
  const widest = known.reduce((x, p) => (Math.abs(p.gapToMedian) > Math.abs(x.gapToMedian) ? p : x));
  const close = known.filter((p) => Math.abs(p.gapToMedian) < 0.005);
  const longest = [...known].reverse().find((p) => isLong(p.id));
  return say(
    `The widest gap is over ${widest.id}: ${gapSize(widest.gapToMedian)}${a(widest.id)} ${widest.gapToMedian >= 0 ? "above" : "below"} the median.`,
    close.length > 0 && `Over ${list(close.map((p) => p.id), 4)} the gap is under half a point, so the rank there could change easily.`,
    longest && (Math.abs(longest.gapToMedian) < 0.0005 ? `Over ${longest.id} it matched the median.` : `Over ${longest.id}, ${gapSize(longest.gapToMedian)} a year ${longest.gapToMedian > 0 ? "more" : "less"} is the figure that matters most, because it adds up every year.`),
  );
}

export function movementReview(periods: PeersData["periods"]): string[] {
  const known = periods.flatMap((p) => (p.now && p.before ? [{ id: p.id, change: p.before.rank - p.now.rank }] : []));
  if (!known.length) return ["The fund was not ranked a month ago, so there is nothing to compare."];
  const up = known.filter((p) => p.change > 0);
  const down = known.filter((p) => p.change < 0);
  const big = known.reduce((a, p) => (Math.abs(p.change) > Math.abs(a.change) ? p : a));
  const long = known.filter((p) => isLong(p.id));
  return say(
    up.length || down.length ? `Its rank improved in ${count(up.length, "period")} and slipped in ${down.length}.` : "Its rank did not change in any period.",
    big.change !== 0 && `The biggest move was ${Math.abs(big.change)} ${Math.abs(big.change) === 1 ? "place" : "places"} ${big.change > 0 ? "up" : "down"}, over ${big.id}.`,
    long.length > 0 && (long.every((p) => Math.abs(p.change) <= 1) ? "Its ranks over three years and longer barely moved, so nothing important has changed." : "Ranks over three years and longer moved too. That can also happen when an old good or bad month drops out of the period."),
    "Short periods jump around every month.",
  );
}

export function costRankReview(costs: { id: string; ter: number }[], own: number): string[] {
  const all = costs.map((c) => c.ter).sort((a, b) => a - b);
  if (all.length < 2) return ["There are no other funds here to compare the cost with."];
  const place = placeIn(all, own, true);
  // What a yearly charge takes from ₹1,00,000 growing at 12% before costs for ten years.
  const left = (ter: number) => 100_000 * (1.12 * (1 - ter / 100)) ** 10;
  const saved = left(all[0]) - left(own);
  return say(
    `The charges here run from ${num(all[0])}% to ${num(all.at(-1)!)}% a year. This fund is number ${place.rank} of ${place.count}, cheapest first.`,
    own > all[0] ? `If two funds both earned 12% a year before costs, ₹1,00,000 kept for ten years would end about ₹${Math.round(saved).toLocaleString("en-IN")} lower at this fund’s cost than at the lowest one.` : "No fund in the category charges less.",
    "Cost is one of the few things known in advance. Returns are not.",
  );
}
