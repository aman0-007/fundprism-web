import type { RollingRisk } from "@/lib/calculations/market-risk";
import type { RiskData, RiskMeasures } from "@/lib/data/tabs/risk";
import { day, duration, monthYear, num, pct, points, rupees } from "@/lib/format";
import { better, count, mean, placeIn, say, share } from "./words";

const whole = (v: number) => pct(v, 0);
/** Never rounds up to "100%" for a share of past readings. */
const most = (v: number) => (v > 0.99 ? "more than 99%" : whole(v));
const size = (v: number, dp = 1) => pct(Math.abs(v), dp);

export function fallsReview(data: RiskData): string[] {
  const { falls } = data;
  const back = falls.filter((f) => f.daysUp !== null);
  const open = falls.filter((f) => f.daysUp === null);
  if (!falls.length) return ["The fund has not had a separate fall to measure yet."];
  const down = back.length ? mean(back.map((f) => f.daysDown)) : 0;
  const up = back.length ? mean(back.map((f) => f.daysUp!)) : 0;
  const slowest = back.reduce((a, f) => (a === null || f.daysUp! > a.daysUp! ? f : a), null as (typeof falls)[number] | null);
  const ratio = up / Math.max(1, down);
  // A fall that is still open counts up to today.
  const today = data.drawdown.series.dates.at(-1)!;
  const since = (peak: string) => Math.round((Date.parse(today) - Date.parse(peak)) / 864e5);
  const oldest = open.reduce((a, f) => (a === null || f.peak < a.peak ? f : a), null as (typeof falls)[number] | null);
  const longest = Math.max(...falls.map((f) => (f.daysUp === null ? since(f.peak) : f.daysDown + f.daysUp)));
  return say(
    back.length > 1 && `${open.length ? "The falls it has recovered from" : "These falls"} lasted ${duration(Math.round(down))} on average and took ${duration(Math.round(up))} to win back${ratio >= 1.3 ? `, so the way up was about ${num(ratio, 1)} times as long` : ratio <= 0.77 ? ", so the way up was quicker than the way down" : ""}.`,
    slowest && !open.length && back.length > 1 && slowest !== falls[0] && `The slowest recovery did not follow the deepest fall: it followed a smaller one of ${size(slowest.depth)} in ${monthYear(slowest.trough)}.`,
    oldest && `${open.length === 1 ? "One fall has" : `${open.length} falls have`} not been won back yet. ${open.length === 1 ? "It" : "The oldest"} began on ${day(oldest.peak)}, ${duration(since(oldest.peak))} ago.`,
    `The longest ${longest === (oldest ? since(oldest.peak) : -1) ? "has kept" : "kept"} the fund below its old high for ${duration(longest)}. Money needed sooner than that could have been caught at a loss.`,
  );
}

export function stressReview(data: RiskData): string[] {
  const past = data.stress.filter((r) => !r.modelled && r.fund !== null);
  const paired = past.filter((r) => r.benchmark !== null);
  const less = paired.filter((r) => r.fund! > r.benchmark!).length;
  const worst = past.reduce((a, r) => (a === null || r.fund! < a.fund! ? r : a), null as (typeof past)[number] | null);
  const place = worst && worst.peers.length > 1 && placeIn(worst.peers.map((p) => p.value), worst.fund!);
  const estimate = data.stress.find((r) => r.modelled && r.fund !== null);
  return say(
    !past.length && "The fund did not exist in any of these falls, so it has not been tested by a large one.",
    paired.length > 0 && (less === paired.length || less === 0
      ? `It lost ${less ? "less" : "more"} than its index in ${paired.length === 1 ? "the one fall" : paired.length === 2 ? "the two falls" : `all ${paired.length} falls`} that both cover.`
      : `It lost less than its index in ${less} of the ${paired.length} falls that both cover.`),
    worst && worst.fund! < 0 && `Its hardest: ${worst.name}, ${pct(worst.fund!)}.${place ? ` ${better(place, "held up better", "held up better", "funds running then")}.` : ""}`,
    estimate && `The 55% case is an estimate from recent behaviour. It would turn ₹1,00,000 into about ${rupees(100_000 * (1 + estimate.fund!))}, but real crashes rarely follow the past closely.`,
  );
}

type Measure = Exclude<keyof RiskMeasures, "cagr">;
const RISING: Record<Measure, string> = {
  volatility: "Its swings have become larger", sharpe: "It has been paid better for its risk", alpha: "It has added more beyond the market",
  beta: "It has become more sensitive to the market", trackingError: "It has moved further from its index",
};
const FALLING: Record<Measure, string> = {
  volatility: "Its swings have become smaller", sharpe: "It has been paid less for its risk", alpha: "It has added less beyond the market",
  beta: "It has become less sensitive to the market", trackingError: "It has moved closer to its index",
};

export function rollingRiskReview(r: RollingRisk, measure: Measure, data: RiskData, months: number): string[] {
  const values = r[measure];
  const percent = measure === "volatility" || measure === "trackingError";
  const show = (v: number) => (measure === "alpha" ? points(v) : percent ? pct(v) : num(v));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const now = values.at(-1)!;
  const place = share(values, (v) => v < now);
  const wide = high - low;
  const before = values.at(-13);
  const moved = before === undefined || wide === 0 ? 0 : (now - before) / wide;
  // Peers are measured over one window only, so they are compared only in that one.
  const peers = data.now?.months === months ? data.now.funds : null;
  const own = peers?.find((f) => f.id === data.meta.id);
  const rank = peers && own && peers.length > 1 && placeIn(peers.map((f) => f[measure]), own[measure], measure === "volatility");
  return say(
    `It has ranged from ${show(low)} in ${monthYear(r.dates[values.indexOf(low)])} to ${show(high)} in ${monthYear(r.dates[values.indexOf(high)])}.`,
    values.length >= 24 && (place > 0.8 ? `Today’s ${show(now)} is above ${most(place)} of its past readings.` : place < 0.2 ? `Today’s ${show(now)} is below ${most(share(values, (v) => v > now))} of its past readings.` : `Today’s ${show(now)} is an ordinary reading for this fund.`),
    Math.abs(moved) > 0.25 && `${(moved > 0 ? RISING : FALLING)[measure]} over the last year.`,
    rank && (measure === "volatility" ? `${better(rank, "is calmer", "are calmer", "funds in its category")}.`
      : measure === "sharpe" || measure === "alpha" ? `It ranks ${rank.rank} of ${rank.count} in its category.`
      : `${better(rank, "has a higher one", "have a higher one", "funds in its category")}. Higher is neither good nor bad here.`),
  );
}

export function histogramReview(data: RiskData): string[] {
  const { values, dates } = data.monthly;
  const gains = values.filter((v) => v > 0);
  const losses = values.filter((v) => v < 0);
  const bad = values.filter((v) => v <= -0.1).length;
  const sum = [...values].sort((a, b) => b - a);
  const worst = Math.min(...values);
  const growth = (x: number[]) => x.reduce((g, v) => g * (1 + v), 1) - 1;
  const top = Math.min(5, Math.floor(values.length / 12));
  return say(
    `It rose in ${whole(gains.length / values.length)} of months.${gains.length && losses.length ? ` A rising month added ${pct(mean(gains))} on average, and a falling one took away ${size(mean(losses))}.` : ""}`,
    bad ? `It lost 10% or more in ${count(bad, "month")} of ${values.length}. The worst was ${monthYear(dates[values.indexOf(worst)])}.` : "It has never lost 10% or more in a month.",
    top >= 2 && growth(values) > 0 && `Without its ${top} best months, the total gain of ${whole(growth(values))} would have been ${whole(growth(sum.slice(top)))}. A few strong months do much of the work.`,
  );
}

export function tailReview(data: RiskData, horizon: "day" | "month"): string[] {
  const t = data.tail[horizon];
  const worst = t.worst[0];
  const times = t.p95.var > 0 ? Math.abs(worst.value) / t.p95.var : 0;
  const when = horizon === "day" ? `on ${day(worst.to)}` : `between ${day(worst.from)} and ${day(worst.to)}`;
  return say(
    worst.value < 0 && `The worst ${horizon} on record was ${pct(worst.value)}, ${when}.`,
    times >= 1.8 && `That is ${num(times, 1)} times the 95% figure, which is why these numbers are a guide and not a limit.`,
    t.p95.var > 0 && `When a ${horizon} did go past the 95% figure, the average loss was ${pct(t.p95.cvar)}, or ${rupees(t.p95.cvar * 100_000)} on ₹1,00,000.`,
    t.p95.var > 0 && (horizon === "month" ? "One month in 20 is about three in every five years." : "One day in 20 is about one a month."),
  );
}
