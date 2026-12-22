"use client";

import { useMemo } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { LineChart } from "@/components/charts/LineChart";
import { COLORS } from "@/config/theme";
import { addMonths, daysBetween, indexOnOrBefore } from "@/lib/calculations/dates";
import { alpha, beta, histogram, horizonReturns, tailLoss, trackingError, worstFalls } from "@/lib/calculations/market-risk";
import { median } from "@/lib/calculations/peers";
import { sip } from "@/lib/calculations/performance";
import { growthOf, monthlyReturns, rollingReturns } from "@/lib/calculations/returns";
import { MIN_CAPTURE_MONTHS, capture, drawdown, ratios } from "@/lib/calculations/risk";
import { day, duration, monthYear, num, pct, points, rupees } from "@/lib/format";
import type { Series } from "@/types";
import type { CalcId, Inputs } from "./calculations";
import { Result, Unavailable } from "./Result";

export interface LabData {
  fund: Series;
  other: Series;
  /** The same series, ending at the last full month for measures built on monthly returns. */
  fundMonths: Series;
  otherMonths: Series;
  fundName: string;
  otherName: string;
  /** Years; bond funds only. */
  duration: number | null;
  debt: boolean;
}
type Props = { data: LabData; inputs: Inputs };

const whole = (v: number) => pct(v, 0);
const two = (v: number) => pct(v, 2);
const own = { color: COLORS.fund, width: 2.5 };
const reference = { color: COLORS.benchmark, dashed: true };
const legendOf = (d: LabData) => [{ name: d.fundName, color: COLORS.fund }, { name: d.otherName, color: COLORS.benchmark, dashed: true }];
const lineRows = (a: Series, b: Series, step: number, f: (v: number) => string) =>
  a.dates.map((d, i) => [day(d), f(a.values[i]), f(b.values[i])]).filter((_, i) => (a.dates.length - 1 - i) % step === 0).reverse();

export const RESULTS: Record<CalcId, (p: Props) => React.ReactNode> = {
  lumpsum: LumpSum, sip: Sip, rolling: Rolling, ratios: Ratios, beta: Beta, drawdown: Deepest, capture: Capture, var: AtRisk, stress: Stress,
};

const NeedMonths = ({ n }: { n: number }) => <Unavailable>This needs at least {n} full months. Choose an earlier start date.</Unavailable>;

function LumpSum({ data, inputs }: Props) {
  const { lines, end, endOther, years } = useMemo(() => {
    const a = growthOf(data.fund, inputs.amount);
    const b = growthOf(data.other, inputs.amount);
    return {
      lines: [{ name: data.fundName, series: a, ...own }, { name: data.otherName, series: b, ...reference }],
      end: a.values.at(-1)!, endOther: b.values.at(-1)!,
      years: daysBetween(a.dates[0], a.dates.at(-1)!) / 365.25,
    };
  }, [data, inputs.amount]);
  const yearly = (v: number) => (v / inputs.amount) ** (1 / years) - 1;
  const long = years > 1;
  return (
    <Result
      title={`Growth of ${rupees(inputs.amount)}`}
      reading={`The fund finished ${rupees(Math.abs(end - endOther))} ${end >= endOther ? "ahead of" : "behind"} ${data.otherName}.`}
      facts={[
        { label: "Final value", value: rupees(end) },
        { label: end >= inputs.amount ? "Gain" : "Loss", value: rupees(Math.abs(end - inputs.amount)), note: pct(end / inputs.amount - 1) },
        { label: long ? "Return a year (CAGR)" : "Return", value: two(long ? yearly(end) : end / inputs.amount - 1) },
        { label: `Same in ${data.otherName}`, value: rupees(endOther), note: long ? `${two(yearly(endOther))} a year` : two(endOther / inputs.amount - 1) },
      ]}
      legend={legendOf(data)}
      table={{ head: ["Date", "Fund", data.otherName], rows: lineRows(lines[0].series, lines[1].series, 21, rupees) }}
      working={[
        { formula: "Final value = amount × last NAV ÷ first NAV", filled: `${rupees(inputs.amount)} × ${num(data.fund.values.at(-1)!, 4)} ÷ ${num(data.fund.values[0], 4)} = ${rupees(end)}` },
        long
          ? { formula: "CAGR = (final value ÷ amount) ^ (1 ÷ years) − 1", filled: `(${rupees(end)} ÷ ${rupees(inputs.amount)}) ^ (1 ÷ ${num(years)}) − 1 = ${two(yearly(end))}` }
          : { formula: "Return = final value ÷ amount − 1", filled: `${rupees(end)} ÷ ${rupees(inputs.amount)} − 1 = ${two(end / inputs.amount - 1)}. Periods of a year or less are not turned into a yearly rate.` },
      ]}
      note="Before tax and exit charges."
    >
      <LineChart lines={lines} format={rupees} height={380} label={`Growth of ${rupees(inputs.amount)}`} />
    </Result>
  );
}

function Sip({ data, inputs }: Props) {
  const months = useMemo(() => monthlyReturns(data.fund).values.length, [data]);
  const step = inputs.stepUp / 100;
  const r = useMemo(() => (months < 2 ? null : { a: sip(data.fund, months, inputs.monthly, step)!, b: sip(data.other, months, inputs.monthly, step)! }), [data, months, inputs.monthly, step]);
  const lines = useMemo(
    () => (r ? [
      { name: data.fundName, series: { dates: r.a.path.dates, values: r.a.path.value }, ...own },
      { name: data.otherName, series: { dates: r.b.path.dates, values: r.b.path.value }, ...reference },
      { name: "Money paid in", series: { dates: r.a.path.dates, values: r.a.path.invested }, color: COLORS.median },
    ] : []),
    [r, data],
  );
  if (!r) return <NeedMonths n={2} />;
  const { a, b } = r;
  const firstNav = data.fund.values[data.fund.dates.indexOf(a.path.dates[0])];
  const rate = (x: number | null) => (x === null ? "No single rate" : two(x));
  return (
    <Result
      title={`${rupees(inputs.monthly)} a month${step ? `, raised ${inputs.stepUp}% a year` : ""}`}
      reading={`${months} payments, one at each month-end. ${a.value >= b.value ? "The fund" : data.otherName} came out ${rupees(Math.abs(a.value - b.value))} ahead.`}
      facts={[
        { label: "Paid in", value: rupees(a.invested) },
        { label: "Worth now", value: rupees(a.value), note: `${a.value >= a.invested ? "Gain" : "Loss"} of ${rupees(Math.abs(a.value - a.invested))}` },
        { label: "Return a year (XIRR)", value: rate(a.xirr) },
        { label: `Same in ${data.otherName}`, value: rupees(b.value), note: `${rate(b.xirr)} a year` },
      ]}
      legend={[...legendOf(data), { name: "Money paid in", color: COLORS.median }]}
      table={{ head: ["Month", "Paid in", "Fund", data.otherName], rows: a.path.dates.map((d, i) => [monthYear(d), rupees(a.path.invested[i]), rupees(a.path.value[i]), rupees(b.path.value[i])]).reverse() }}
      working={[
        { formula: "Units bought each month = payment ÷ NAV that day", filled: `First payment: ${rupees(inputs.monthly)} ÷ ${num(firstNav, 4)} on ${day(a.path.dates[0])} = ${num(inputs.monthly / firstNav, 3)} units` },
        { formula: "Worth now = all units × latest NAV", filled: `${num(a.value / data.fund.values.at(-1)!, 3)} units × ${num(data.fund.values.at(-1)!, 4)} = ${rupees(a.value)}` },
        { formula: "XIRR = the yearly rate that makes every dated payment grow to the final value", filled: `Found by trial: ${months} payments totalling ${rupees(a.invested)} grow to ${rupees(a.value)} at ${rate(a.xirr)} a year.` },
      ]}
      note="Before tax and exit charges."
    >
      <LineChart lines={lines} format={rupees} height={380} label="Value of the SIP against the money paid in" />
    </Result>
  );
}

function Rolling({ data, inputs }: Props) {
  const years = Number(inputs.window);
  const r = useMemo(() => ({ a: rollingReturns(data.fund, years * 12, 5), b: rollingReturns(data.other, years * 12, 5) }), [data, years]);
  const lines = useMemo(() => [{ name: data.fundName, series: r.a, ...own }, { name: data.otherName, series: r.b, ...reference }], [r, data]);
  const v = r.a.values;
  if (v.length < 2) return <Unavailable>A {years}-year window needs more than {years} year{years > 1 ? "s" : ""} between the two dates. Choose an earlier start date or a shorter window.</Unavailable>;
  const beat = v.filter((x, i) => x > r.b.values[i]).length / v.length;
  const [lo, hi, mid] = [Math.min(...v), Math.max(...v), median(v)];
  const positive = v.filter((x) => x > 0).length / v.length;
  const last = r.a.dates.length - 1;
  const startOfLast = indexOnOrBefore(data.fund.dates, addMonths(r.a.dates[last], -12 * years));
  return (
    <Result
      title={`Every ${years}-year holding period`}
      reading={`Across ${v.length} start dates, the fund beat ${data.otherName} ${whole(beat)} of the time.`}
      facts={[
        { label: "Middle result", value: pct(mid), note: years > 1 ? "A year" : undefined },
        { label: "Worst start date", value: pct(lo), note: `Ended ${day(r.a.dates[v.indexOf(lo)])}` },
        { label: "Best start date", value: pct(hi), note: `Ended ${day(r.a.dates[v.indexOf(hi)])}` },
        { label: "Made money", value: whole(positive), note: "Of all holding periods" },
      ]}
      legend={legendOf(data)}
      table={{ head: ["Ending on", "Fund", data.otherName], rows: lineRows(r.a, r.b, 4, two) }}
      working={[
        { formula: years > 1 ? "Return of one window = (end NAV ÷ start NAV) ^ (1 ÷ years) − 1" : "Return of one window = end NAV ÷ start NAV − 1", filled: `Latest window, ending ${day(r.a.dates[last])}: ${num(data.fund.values.at(-1)!, 4)} ÷ ${num(data.fund.values[startOfLast], 4)}${years > 1 ? `, to the power 1 ÷ ${years},` : ""} − 1 = ${two(v[last])}` },
        { formula: "Repeat for a window ending every fifth trading day", filled: `${v.length} windows between ${day(r.a.dates[0])} and ${day(r.a.dates[last])}` },
      ]}
    >
      <LineChart lines={lines} format={pct} axisFormat={data.debt ? pct : whole} zeroLine={!data.debt} height={380} label={`Rolling ${years}-year returns`} />
    </Result>
  );
}

/** Monthly returns of both series, shared by the ratio calculations. */
function useMonthly(data: LabData) {
  return useMemo(() => {
    const a = monthlyReturns(data.fundMonths);
    return { dates: a.dates, a: a.values, b: monthlyReturns(data.otherMonths).values };
  }, [data]);
}

function Ratios({ data, inputs }: Props) {
  const m = useMonthly(data);
  if (m.a.length < 12) return <NeedMonths n={12} />;
  const rf = inputs.rf / 100;
  const a = ratios(m.a, rf);
  const b = ratios(m.b, rf);
  const sortino = (x: number | null) => (x === null ? "No shortfalls" : num(x));
  const rows: [string, string, string][] = [
    ["Return a year", two(a.cagr), two(b.cagr)], ["Volatility", two(a.volatility), two(b.volatility)], ["Downside volatility", two(a.downside), two(b.downside)],
    ["Sharpe ratio", num(a.sharpe), num(b.sharpe)], ["Sortino ratio", sortino(a.sortino), sortino(b.sortino)],
  ];
  return (
    <Result
      title="Return for the risk taken"
      reading={a.cagr < rf ? "The fund returned less than the risk-free rate, so its ratios are negative: a safe deposit would have done better." : `${a.sharpe >= b.sharpe ? "The fund" : data.otherName} earned more for each unit of risk.`}
      facts={[
        { label: "Sharpe ratio", value: num(a.sharpe), note: `${data.otherName}: ${num(b.sharpe)}` },
        { label: "Sortino ratio", value: sortino(a.sortino), note: `${data.otherName}: ${sortino(b.sortino)}` },
        { label: "Return a year", value: two(a.cagr) },
        { label: "Volatility", value: two(a.volatility) },
      ]}
      legend={[{ name: data.fundName, color: COLORS.fund }, { name: data.otherName, color: COLORS.benchmark }]}
      table={{ head: ["Measure", "Fund", data.otherName], rows }}
      working={[
        { formula: "Sharpe = (return − risk-free rate) ÷ volatility", filled: `(${two(a.cagr)} − ${two(rf)}) ÷ ${two(a.volatility)} = ${num(a.sharpe)}` },
        { formula: "Sortino = (return − risk-free rate) ÷ downside volatility", filled: a.sortino === null ? "Every month beat the risk-free rate, so there is no downside to divide by." : `(${two(a.cagr)} − ${two(rf)}) ÷ ${two(a.downside)} = ${num(a.sortino)}` },
        { formula: "Volatility = standard deviation of monthly returns × √12", filled: `From ${m.a.length} monthly returns. Downside volatility counts only the months below the risk-free rate.` },
      ]}
      note={`${m.a.length} monthly returns.`}
    >
      <BarChart
        horizontal
        showValues
        categories={["Return a year", "Volatility", "Downside volatility"]}
        series={[{ name: "Fund", values: [a.cagr, a.volatility, a.downside], color: COLORS.fund }, { name: data.otherName, values: [b.cagr, b.volatility, b.downside], color: COLORS.benchmark }]}
        format={two}
        axisFormat={pct}
        height={240}
        label="Return, volatility and downside volatility compared"
      />
    </Result>
  );
}

function Beta({ data, inputs }: Props) {
  const m = useMonthly(data);
  if (m.a.length < 12) return <NeedMonths n={12} />;
  const rf = inputs.rf / 100;
  const be = beta(m.a, m.b);
  const al = alpha(m.a, m.b, rf);
  const te = trackingError(m.a, m.b);
  const ra = ratios(m.a, rf).cagr;
  const rb = ratios(m.b, rf).cagr;
  const expected = rf + be * (rb - rf);
  const info = te ? (ra - rb) / te : null;
  return (
    <Result
      title="What the market explains, and what is left"
      reading={`With a beta of ${num(be)}, the fund should have returned ${pct(expected)} a year. It returned ${pct(ra)}.`}
      facts={[
        { label: "Beta", value: num(be), note: `Moves ${num(be)}% for each 1%` },
        { label: "Alpha a year", value: points(al, 2), note: al >= 0 ? "More than beta explains" : "Less than beta explains" },
        { label: "Tracking error", value: two(te), note: "Yearly distance from it" },
        { label: "Information ratio", value: info === null ? "None" : num(info), note: "Extra return ÷ tracking error" },
      ]}
      table={{ head: ["Month", "Fund", data.otherName, "Difference"], rows: m.dates.map((d, i) => [monthYear(d), two(m.a[i]), two(m.b[i]), points(m.a[i] - m.b[i], 2)]).reverse() }}
      working={[
        { formula: "Beta = covariance of the two monthly returns ÷ variance of the comparison", filled: `From ${m.a.length} pairs of monthly returns = ${num(be)}` },
        { formula: "Alpha = fund return − [risk-free rate + beta × (comparison return − risk-free rate)]", filled: `${two(ra)} − [${two(rf)} + ${num(be)} × (${two(rb)} − ${two(rf)})] = ${points(al, 2)}` },
        { formula: "Information ratio = (fund return − comparison return) ÷ tracking error", filled: info === null ? "Tracking error is zero." : `(${two(ra)} − ${two(rb)}) ÷ ${two(te)} = ${num(info)}` },
      ]}
      note={`Measured against ${data.otherName}, ${m.a.length} months.`}
    >
      <BarChart
        horizontal
        showValues
        categories={["Risk-free rate", "From market exposure", "Alpha", "Fund return"]}
        series={[{ name: "A year", color: COLORS.fund, negativeColor: COLORS.median, values: [rf, expected - rf, al, ra] }]}
        format={two}
        axisFormat={pct}
        height={250}
        label="Fund return split into risk-free rate, market exposure and alpha"
      />
    </Result>
  );
}

function Deepest({ data, inputs }: Props) {
  const r = useMemo(() => ({ a: drawdown(data.fund), b: drawdown(data.other), falls: worstFalls(data.fund, 5) }), [data]);
  const lines = useMemo(() => [{ name: data.fundName, series: r.a.series, color: COLORS.fund, area: true }, { name: data.otherName, series: r.b.series, ...reference, width: 1.5 }], [r, data]);
  const highlight = useMemo(() => ({ from: r.a.peak, to: r.a.recovered ?? r.a.series.dates.at(-1)! }), [r]);
  const { a, b } = r;
  if (a.max === 0) return <Unavailable>The fund never fell below an earlier high between these dates. Choose a longer period.</Unavailable>;
  const nav = (d: string) => data.fund.values[data.fund.dates.indexOf(d)];
  return (
    <Result
      title="Falls from the highest point so far"
      reading={`${rupees(inputs.amount)} at the peak on ${day(a.peak)} would have shrunk to ${rupees(inputs.amount * (1 + a.max))} by ${day(a.trough)}.`}
      facts={[
        { label: "Deepest fall", value: two(a.max), note: `${data.otherName}: ${two(b.max)}` },
        { label: "Time falling", value: duration(daysBetween(a.peak, a.trough)) },
        { label: "Time to recover", value: a.daysToRecover === null ? "Not yet" : duration(a.daysToRecover), note: a.recovered ? `Back on ${day(a.recovered)}` : "Still below its old high" },
        { label: "Right now", value: two(a.current), note: "Against its highest point" },
      ]}
      legend={legendOf(data)}
      table={{ head: ["From", "Lowest on", "Depth", "Recovered on"], rows: r.falls.map((f) => [day(f.peak), day(f.trough), two(f.depth), f.recovered ? day(f.recovered) : "Not yet"]) }}
      working={[
        { formula: "Fall = lowest NAV ÷ highest NAV before it − 1", filled: `${num(nav(a.trough), 4)} ÷ ${num(nav(a.peak), 4)} − 1 = ${two(a.max)}` },
        { formula: "Gain needed to recover = 1 ÷ (1 + fall) − 1", filled: `1 ÷ (1 − ${two(Math.abs(a.max))}) − 1 = ${two(1 / (1 + a.max) - 1)}. Getting back always needs a bigger rise than the fall.` },
      ]}
      note="The data table lists the five deepest falls. The shaded stretch is the worst one."
    >
      <LineChart lines={lines} format={pct} axisFormat={data.debt ? pct : whole} max={0} highlight={highlight} height={380} label="Fall from previous peak over time" />
    </Result>
  );
}

function Capture({ data }: Props) {
  const m = useMonthly(data);
  const c = useMemo(() => capture(data.fundMonths, data.otherMonths, m.a.length), [data, m]);
  if (m.a.length < 12) return <NeedMonths n={12} />;
  if (!c) return <Unavailable>{data.otherName} had fewer than {MIN_CAPTURE_MONTHS} rising or falling months between these dates, so the ratio would mostly be chance. Choose a longer period or another comparison.</Unavailable>;
  const side = (up: boolean) => m.b.flatMap((b, i) => ((up ? b > 0 : b < 0) ? [[m.a[i], b]] : []));
  const yearly = (x: number[]) => x.reduce((g, r) => g * (1 + r), 1) ** (12 / x.length) - 1;
  const [uf, ub, df, db] = [side(true).map((x) => x[0]), side(true).map((x) => x[1]), side(false).map((x) => x[0]), side(false).map((x) => x[1])].map(yearly);
  return (
    <Result
      title="Pace in rising and falling months"
      reading={c.up > c.down ? "The fund took more of the rises than of the falls, which is the pattern to look for." : "The fund took more of the falls than of the rises."}
      facts={[
        { label: "Up capture", value: pct(c.up), note: `${c.upMonths} rising months` },
        { label: "Down capture", value: pct(c.down), note: `${c.downMonths} falling months` },
        { label: "Capture ratio", value: num(c.up / c.down), note: "Above 1 is good" },
      ]}
      legend={[{ name: data.fundName, color: COLORS.fund }, { name: data.otherName, color: COLORS.benchmark }]}
      table={{ head: ["Months", "Fund pace a year", `${data.otherName} pace a year`, "Capture"], rows: [["Rising", two(uf), two(ub), pct(c.up)], ["Falling", two(df), two(db), pct(c.down)]] }}
      working={[
        { formula: "Up capture = fund’s yearly pace in rising months ÷ comparison’s pace in the same months", filled: `${two(uf)} ÷ ${two(ub)} = ${pct(c.up)}` },
        { formula: "Down capture = the same for falling months", filled: `${two(df)} ÷ ${two(db)} = ${pct(c.down)}` },
      ]}
      note={`Rising and falling months are set by ${data.otherName}.`}
    >
      <BarChart
        horizontal
        categories={[`Rising (${c.upMonths})`, `Falling (${c.downMonths})`]}
        series={[{ name: "Fund", values: [uf, df], color: COLORS.fund }, { name: data.otherName, values: [ub, db], color: COLORS.benchmark }]}
        format={pct}
        axisFormat={whole}
        showValues
        height={220}
        label="Yearly pace of returns in rising and falling months"
      />
    </Result>
  );
}

function AtRisk({ data, inputs }: Props) {
  const days = Number(inputs.horizon);
  const level = Number(inputs.confidence) / 100;
  const r = useMemo(() => {
    const returns = horizonReturns(data.fund.values, days);
    return returns.length < 100 ? null : { returns, tail: tailLoss(returns, level), other: tailLoss(horizonReturns(data.other.values, days), level), bins: histogram(returns, data.debt ? (days === 1 ? 0.001 : 0.0025) : days === 1 ? 0.005 : 0.02) };
  }, [data, days, level]);
  if (!r) return <Unavailable>This needs at least 100 past stretches to be meaningful. Choose an earlier start date.</Unavailable>;
  const { tail } = r;
  const span = { 1: "day", 5: "week", 21: "month" }[days]!;
  const dp = data.debt || days === 1 ? 2 : 0;
  const cut = -tail.var;
  const count = (v: number) => `${v} times`;
  const odds = level === 0.99 ? "99 of 100" : level === 0.95 ? "19 of 20" : "9 of 10";
  const money = (v: number) => (v >= 0 ? rupees(v * inputs.amount) : `${rupees(-v * inputs.amount)} gain`);
  return (
    <Result
      title={`Every past one-${span} return`}
      reading={tail.var > 0 ? `In ${odds} ${span}s, ${rupees(inputs.amount)} lost less than ${rupees(tail.var * inputs.amount)}.` : `Even at the bad end of ${odds} ${span}s, the fund did not lose money.`}
      facts={[
        { label: `VaR ${inputs.confidence}%`, value: money(tail.var), note: two(tail.var) },
        { label: `CVaR ${inputs.confidence}%`, value: money(tail.cvar), note: "Average of the results beyond that" },
        { label: `Worst ${span}`, value: two(Math.min(...r.returns)) },
        { label: `VaR of ${data.otherName}`, value: money(r.other.var), note: two(r.other.var) },
      ]}
      legend={[{ name: "At or beyond the VaR line", color: COLORS.median }, { name: "Everything else", color: COLORS.fund }]}
      table={{ head: ["Return", "Times"], rows: r.bins.map((b) => [`${pct(b.from, 2)} to ${pct(b.to, 2)}`, b.count]) }}
      working={[
        { formula: "VaR = the loss at the chosen point when all past returns are sorted", filled: `${r.returns.length.toLocaleString("en-IN")} returns sorted worst first. The one at position ${Math.max(1, Math.round((1 - level) * r.returns.length))} is ${two(cut)}.` },
        { formula: "CVaR = average of that return and everything worse", filled: `${two(-tail.cvar)} × ${rupees(inputs.amount)} = ${rupees(Math.abs(tail.cvar) * inputs.amount)}` },
      ]}
      note={`${days > 1 ? "Stretches overlap. " : ""}Future losses can be larger than any in the past.`}
    >
      <BarChart
        stacked
        categories={r.bins.map((b) => pct(b.from, dp))}
        heading={(i) => `${pct(r.bins[i].from, 2)} to ${pct(r.bins[i].to, 2)}`}
        series={[
          { name: "Beyond VaR", color: COLORS.median, values: r.bins.map((b) => r.returns.filter((x) => x >= b.from - 1e-12 && x < b.to - 1e-12 && x <= cut).length) },
          { name: "Everything else", color: COLORS.fund, values: r.bins.map((b) => r.returns.filter((x) => x >= b.from - 1e-12 && x < b.to - 1e-12 && x > cut).length) },
        ]}
        format={count}
        axisFormat={String}
        height={340}
        label={`Spread of past one-${span} returns, with the worst ones marked`}
      />
    </Result>
  );
}

/** Suggested shock when none has been typed: 30% for shares, 2 points for bonds. */
export const defaultShock = (debt: boolean) => (debt ? 2 : 30);

function Stress({ data, inputs }: Props) {
  const m = useMonthly(data);
  const shock = inputs.shock || defaultShock(data.debt);
  if (!data.debt && m.a.length < 12) return <NeedMonths n={12} />;
  const be = data.debt ? null : beta(m.a, m.b);
  const loss = (s: number) => Math.max(-1, data.debt ? (-data.duration! * s) / 100 : (-be! * s) / 100);
  const hit = loss(shock);
  const steps = data.debt ? [0.5, 1, 1.5, 2, 3] : [10, 20, 30, 40, 55];
  const all = [...new Set([...steps, shock])].sort((a, b) => a - b);
  const name = (s: number) => (data.debt ? `+${s} pts` : `−${s}%`);
  const left = inputs.amount * (1 + hit);
  return (
    <Result
      title={data.debt ? "Estimated effect of a rise in interest rates" : `Estimated effect of a fall in ${data.otherName}`}
      reading={`If ${data.debt ? `rates rose ${shock} points` : `${data.otherName} fell ${shock}%`}, ${rupees(inputs.amount)} would become about ${rupees(left)}.`}
      facts={[
        { label: "Estimated change", value: pct(hit) },
        { label: "Money lost", value: rupees(inputs.amount - left) },
        data.debt ? { label: "Duration", value: `${num(data.duration!)} years`, note: "Sensitivity to rates" } : { label: "Beta used", value: num(be!), note: `From ${m.a.length} months` },
        { label: "Rise needed to recover", value: hit > -1 ? pct(1 / (1 + hit) - 1) : "Not possible" },
      ]}
      table={{ head: [data.debt ? "Rate rise" : "Market fall", "Fund estimate", `On ${rupees(inputs.amount)}`], rows: all.map((s) => [name(s), two(loss(s)), rupees(inputs.amount * (1 + loss(s)))]) }}
      working={[
        data.debt
          ? { formula: "Change = −duration × rise in rates", filled: `−${num(data.duration!)} × ${shock} points = ${two(hit)}, before any interest earned.` }
          : { formula: "Change = beta × market fall", filled: `${num(be!)} × −${shock}% = ${two(hit)}` },
        { formula: "This is an estimate, not a forecast", filled: data.debt ? "It assumes every rate rises equally and at once. It leaves out defaults." : "It assumes the fund keeps moving with the market as it did between your dates. In real crashes funds often move together more than usual." },
      ]}
      note="Modelled, not history."
    >
      <BarChart
        categories={all.map(name)}
        series={[{ name: "Fund estimate", color: COLORS.fund, negativeColor: COLORS.median, values: all.map(loss) }]}
        format={pct}
        axisFormat={data.debt ? pct : whole}
        showValues
        height={320}
        label="Estimated fund change for shocks of different sizes"
      />
    </Result>
  );
}
