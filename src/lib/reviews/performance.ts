import type { SipResult } from "@/lib/calculations/performance";
import type { PerformanceData } from "@/lib/data/tabs/performance";
import { MONTHS, day, num, pct, rupees } from "@/lib/format";
import type { Series } from "@/types";
import { count, isLong, isYearly, list, mean, say, share, times } from "./words";

const whole = (v: number) => pct(v, 0);
const size = (v: number, dp = 1) => pct(Math.abs(v), dp);
const gapSize = (v: number) => `${num(Math.abs(v) * 100, 1)} points`;

/** Yearly growth between the first and last value of a series. */
function yearly(s: Series): number | null {
  const years = (Date.parse(s.dates.at(-1)!) - Date.parse(s.dates[0])) / (365.25 * 864e5);
  return years < 1 ? null : (s.values.at(-1)! / s.values[0]) ** (1 / years) - 1;
}

export function growthReview(fund: Series, index: Series | undefined): string[] {
  const own = yearly(fund);
  const start = index ? Math.max(0, fund.dates.findIndex((d) => d >= index.dates[0])) : 0;
  const from = { dates: fund.dates.slice(start), values: fund.values.slice(start) };
  const theirs = index && yearly(index);
  const paired = yearly(from);
  const gap = theirs !== null && theirs !== undefined && paired !== null ? paired - theirs : null;
  const days = (Date.parse(fund.dates.at(-1)!) - Date.parse(fund.dates[0])) / 864e5;
  const low = Math.min(...fund.values);
  const end = fund.values.at(-1)!;
  const total = end / fund.values[0] - 1;
  // How much of the whole gain came in the last year on the chart.
  const yearAgo = fund.dates.length > 500 ? fund.values[fund.values.length - 250] : null;
  const recent = yearAgo && total > 0.1 ? (end - yearAgo) / (end - fund.values[0]) : null;
  return say(
    own === null ? `That is ${pct(total)} in total.` : days < 400 ? `That is ${pct(total)} in one year.` : `That works out to ${pct(own)} a year.`,
    gap !== null && (Math.abs(gap) < 0.001 ? "Its index grew at almost the same pace." : `It grew ${gapSize(gap)} a year ${gap > 0 ? "faster" : "slower"} than its index${start > 0 ? " over the time both have prices" : ""}. ${days > 1000 && Math.abs(gap) >= 0.005 ? "Over many years a gap like this adds up." : ""}`.trim()),
    low < fund.values[0] * 0.98 ? `Along the way the ₹10,000 was once worth ${rupees(low)}, on ${day(fund.dates[fund.values.indexOf(low)])}.` : "It never dropped noticeably below the starting amount.",
    recent !== null && (recent > 0.5 ? `${whole(Math.min(recent, 1))} of the gain came in the last year, so the result depends a lot on recent months.` : recent < 0 && "The last year reduced the gain. Most of it was made earlier."),
  );
}

export function trailingReview(rows: PerformanceData["trailing"]): string[] {
  const known = rows.filter((r) => r.fund !== null && r.median !== null).map((r) => ({ ...r, gap: r.fund! - r.median! }));
  if (!known.length) return ["The fund is too new to compare yet."];
  const best = known.reduce((a, r) => (r.gap > a.gap ? r : a));
  const worst = known.reduce((a, r) => (r.gap < a.gap ? r : a));
  const older = known.filter((r) => isLong(r.period));
  const newer = known.filter((r) => !isLong(r.period));
  const ahead = (x: typeof known) => share(x, (r) => r.gap > 0);
  return say(
    best.gap > 0 && `It is furthest ahead of the category median over ${best.period}, by ${gapSize(best.gap)}${isYearly(best.period) ? " a year" : ""}.`,
    worst.gap < 0 && `It is furthest behind over ${worst.period}, by ${gapSize(worst.gap)}${isYearly(worst.period) ? " a year" : ""}.`,
    older.length > 0 && newer.length > 0 && (
      ahead(older) === 1 && ahead(newer) < 0.5 ? "It leads over the long periods but has been weaker lately."
      : ahead(older) === 0 && ahead(newer) > 0.5 ? "It has done better lately, but still trails over the long periods."
      : ahead(older) === 1 && ahead(newer) === 1 ? "It leads over every period, long and short."
      : ahead(older) === 0 && ahead(newer) === 0 && "It trails over every period, long and short."),
    "Every bar ends today, so a good or bad last few months shows up in all of them. Rolling returns avoid that.",
  );
}

export function yearsReview(years: PerformanceData["years"]): string[] {
  const full = years.filter((y) => !y.partial);
  if (!full.length) return ["The fund has not completed a calendar year yet."];
  const best = full.reduce((a, y) => (y.fund > a.fund ? y : a));
  const worst = full.reduce((a, y) => (y.fund < a.fund ? y : a));
  const down = full.filter((y) => y.fund < 0);
  const kept = down.filter((y) => y.benchmark !== null);
  const held = kept.filter((y) => y.fund > y.benchmark!).length;
  const middle = full.filter((y) => y.fund > y.median).length;
  return say(
    full.length > 1 && `Its best full year was ${best.year} at ${pct(best.fund)}, and its weakest ${worst.year} at ${pct(worst.fund)}.`,
    !down.length && `It has not had a losing calendar year in ${count(full.length, "full year")}.`,
    down.length > 0 && `It lost money in ${down.length > 4 ? `${down.length} of ${full.length} years` : list(down.map((y) => String(y.year)), 4)}.`,
    kept.length > 0 && (kept.length === 1 ? `In ${kept[0].year} it lost ${held ? "less" : "more"} than its index.` : `It did better than its index in ${held === kept.length ? "all" : held || "none"} of the ${kept.length} losing years that both cover.`),
    `It beat the middle fund of its category in ${middle} of ${count(full.length, "full year")}.`,
  );
}

export function sipReview(own: SipResult, index: SipResult | null, nav: Series): string[] {
  const gain = own.value - own.invested;
  const under = own.path.value.filter((v, i) => v < own.path.invested[i]).length;
  const from = nav.dates.findIndex((d) => d >= own.path.dates[0]);
  const lump = own.invested * (nav.values.at(-1)! / nav.values[Math.max(0, from)]);
  const gap = lump / own.value - 1;
  return say(
    `${gain >= 0 ? `The gain is ${rupees(gain)}` : `It is down ${rupees(-gain)}`}, ${size(gain / own.invested)} of the money paid in.`,
    index && `The same payments into the index would be worth ${rupees(Math.abs(own.value - index.value))} ${own.value >= index.value ? "less" : "more"}.`,
    under > 0 ? `At ${under} of ${own.path.dates.length} month-ends the SIP was worth less than the money paid in.` : "At no month-end was the SIP worth less than the money paid in.",
    Math.abs(gap) > 0.02 && `Paying everything on the first day would have given ${rupees(lump)}, ${gap > 0 ? "more, because the NAV mostly rose" : "less, because the monthly payments bought at lower prices"}.`,
  );
}

export function monthsReview(rows: PerformanceData["monthly"]): string[] {
  const all = rows.flatMap((r) => r.months.flatMap((v, m) => (v === null ? [] : [{ v, m, year: r.year }]))).sort((a, b) => a.year - b.year || a.m - b.m);
  if (!all.length) return ["The fund has not completed a month yet."];
  const name = (x: (typeof all)[number]) => `${MONTHS[x.m]} ${x.year}`;
  const best = all.reduce((a, x) => (x.v > a.v ? x : a));
  const worst = all.reduce((a, x) => (x.v < a.v ? x : a));
  let run = 0;
  let longest = { length: 0, end: all[0] };
  for (const x of all) {
    run = x.v < 0 ? run + 1 : 0;
    if (run > longest.length) longest = { length: run, end: x };
  }
  return say(
    `The best month was ${name(best)} at ${pct(best.v)}, and the worst ${name(worst)} at ${pct(worst.v)}.`,
    longest.length > 1 && `Its longest run of falling months was ${longest.length} in a row, ending in ${name(longest.end)}.`,
    all.length >= 60 && `A typical month moved it ${size(mean(all.map((x) => Math.abs(x.v))))} up or down. No calendar month is reliably good or bad: any pattern down a column is mostly chance.`,
  );
}

export function excessReview(rows: PerformanceData["excess"]): string[] {
  const all = rows.flatMap((r) => r.months.filter((v) => v !== null));
  if (!all.length) return ["The fund and its index have no full month in common yet."];
  const ahead = all.filter((v) => v > 0);
  const behind = all.filter((v) => v < 0);
  const average = mean(all);
  const win = ahead.length ? mean(ahead) : 0;
  const lose = behind.length ? -mean(behind) : 0;
  const often = ahead.length / all.length;
  return say(
    ahead.length > 0 && behind.length > 0 && `When it was ahead of its index, the lead averaged ${gapSize(win)}. When behind, the gap averaged ${gapSize(lose)}.`,
    average > 0 && often < 0.5 ? "It trailed more often than it led, but its leads were larger, so it came out ahead on average."
      : average < 0 && often > 0.5 ? "It led more often than it trailed, but its bad months were larger, so it came out behind on average."
      : `On average it was ${num(Math.abs(average) * 100, 2)} points a month ${average >= 0 ? "ahead of" : "behind"} its index.`,
    all.length < 36 ? `That is only ${count(all.length, "month")}, too few to tell skill from luck.` : `The gap was under one point in ${whole(share(all, (v) => Math.abs(v) < 0.01))} of months.`,
  );
}

export function medianReview(series: Series, middle: number, isNav: boolean): string[] {
  const above = series.values.map((v) => v >= middle);
  let crossings = 0;
  for (let i = 1; i < above.length; i++) if (above[i] !== above[i - 1]) crossings++;
  const low = Math.min(...series.values);
  const high = Math.max(...series.values);
  const now = series.values.at(-1)!;
  if (isNav) {
    return say(
      `The NAV has crossed its median ${times(crossings)} in this period.${crossings <= 5 ? " Few crossings mean one long climb or fall, not a price moving around a level." : ""}`,
      now >= high * 0.98 ? "It is at or near its highest point in the period." : `It is ${size(now / high - 1)} below its highest point in the period.`,
      "A high NAV does not make a fund expensive. It only shows how far the fund has grown since it began.",
    );
  }
  return say(
    `The reading has crossed its median ${times(crossings)}, moving between ${pct(low)} and ${pct(high)}.`,
    above.at(-1) ? "Holders up to today did better than at least half of earlier holders." : "Holders up to today did worse than at least half of earlier holders.",
    "Strong and weak spells have followed each other, so a high reading is no sign that the next one will be high.",
  );
}

export function averagesReview(nav: Series, short: Series, long: Series): string[] {
  const [now, s, l] = [nav, short, long].map((x) => x.values.at(-1)!);
  const by = new Map(long.dates.map((d, i) => [d, long.values[i]]));
  const paired = nav.dates.flatMap((d, i) => (by.has(d) ? [nav.values[i] >= by.get(d)!] : []));
  let start = paired.length - 1;
  while (start > 0 && paired[start - 1] === paired.at(-1)) start--;
  const since = nav.dates[nav.dates.length - (paired.length - start)];
  return say(
    paired.length > 0 && `The NAV has been ${paired.at(-1) ? "above" : "below"} its 200-day average since ${day(since)}, and above it on ${whole(share(paired, (x) => x))} of days in this period.`,
    now >= s && s >= l ? "The recent average is above the longer one and the NAV is above both, which is what a steady rise looks like."
      : now < s && s < l ? "The recent average is below the longer one and the NAV is below both, which is what a continuing fall looks like."
      : "The NAV and its two averages are out of order, which usually means the direction has changed recently.",
    "These lines follow the price, so they describe what has happened and do not say what comes next.",
  );
}
