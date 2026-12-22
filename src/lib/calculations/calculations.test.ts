import { describe, expect, it } from "vitest";
import type { Security, Series } from "@/types";
import { attribution, contributions } from "./attribution";
import { addMonths, indexOnOrBefore } from "./dates";
import { alpha, beta, histogram, rollingRisk, skewness, tailLoss, trackingError, worstFalls } from "./market-risk";
import { calendarYears, movingAverage, sip, xirr } from "./performance";
import { rankPeers, quartileBands, quartileOf, splitAtLevel } from "./peers";
import { monthlyReturns, periodReturn, rollingReturns } from "./returns";
import { correlation, overlap } from "./compare";
import { assetChange, houseShares, type FundAssets } from "./industry";
import { capture, drawdown, ratios, sharpe, volatility } from "./risk";

/** Month-end series starting 31 Jan 2020 at 100. */
function fromMonthly(returns: number[]): Series {
  const dates = ["2020-01-31"];
  const values = [100];
  returns.forEach((r, i) => {
    dates.push(addMonths("2020-01-31", i + 1));
    values.push(values[i] * (1 + r));
  });
  return { dates, values };
}

describe("dates", () => {
  it("keeps month-ends as month-ends", () => {
    expect(addMonths("2024-02-29", -12)).toBe("2023-02-28");
    expect(addMonths("2023-02-28", 1)).toBe("2023-03-31");
    expect(addMonths("2024-03-15", -1)).toBe("2024-02-15");
  });
  it("finds the last date on or before", () => {
    const d = ["2024-01-01", "2024-01-03", "2024-01-05"];
    expect(indexOnOrBefore(d, "2024-01-04")).toBe(1);
    expect(indexOnOrBefore(d, "2023-12-31")).toBe(-1);
  });
});

describe("returns", () => {
  const s = fromMonthly(Array(24).fill(0.01));
  it("is absolute up to a year and annualised after", () => {
    expect(periodReturn(s, 6)!.value).toBeCloseTo(1.01 ** 6 - 1, 10);
    expect(periodReturn(s, 24)!.value).toBeCloseTo(1.01 ** 12 - 1, 10);
  });
  it("returns null without enough history", () => {
    expect(periodReturn(s, 36)).toBeNull();
  });
  it("rolls over every window, including the latest", () => {
    const r = rollingReturns(s, 12);
    expect(r.values).toHaveLength(13);
    expect(r.dates.at(-1)).toBe(s.dates.at(-1));
    expect(monthlyReturns(s).values).toHaveLength(24);
  });
});

describe("risk", () => {
  it("measures volatility and Sharpe from monthly returns", () => {
    const s = fromMonthly(Array.from({ length: 36 }, (_, i) => (i % 2 ? 0.03 : -0.01)));
    // Sample stdev of ±2% around the mean = 0.02 × √(36/35)
    const vol = 0.02 * Math.sqrt(36 / 35) * Math.sqrt(12);
    expect(volatility(s)!).toBeCloseTo(vol, 10);
    const cagr = (1.03 * 0.99) ** 6 - 1;
    expect(sharpe(s, 36, 0.05)!).toBeCloseTo((cagr - 0.05) / vol, 10);
  });
  it("finds the deepest fall and when it was recovered", () => {
    const dates = ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-08"];
    const d = drawdown({ dates, values: [100, 120, 90, 110, 121] });
    expect(d.max).toBeCloseTo(-0.25, 10);
    expect([d.peak, d.trough, d.recovered]).toEqual(["2024-01-02", "2024-01-03", "2024-01-08"]);
    expect(d.daysToRecover).toBe(5);
    expect(drawdown({ dates, values: [100, 120, 90, 110, 119] }).recovered).toBeNull();
  });
  it("gives 100% capture for the benchmark itself, and scales with the fund", () => {
    const r = Array.from({ length: 36 }, (_, i) => (i % 3 ? 0.02 : -0.02));
    const b = fromMonthly(r);
    expect(capture(b, b)!.up).toBeCloseTo(1, 10);
    expect(capture(b, b)!.pace.up[1]).toBeCloseTo(1.02 ** 12 - 1, 10);
    const half = capture(fromMonthly(r.map((x) => x / 2)), b)!;
    expect(half.up).toBeCloseTo((1.01 ** 12 - 1) / (1.02 ** 12 - 1), 10);
    expect(capture(fromMonthly(r.map(Math.abs)), fromMonthly(r.map(Math.abs)))).toBeNull(); // no falling months
    expect(half.down).toBeCloseTo((0.99 ** 12 - 1) / (0.98 ** 12 - 1), 10);
  });
});

describe("peers", () => {
  it("splits a value scale into quartile bands without gaps", () => {
    const bands = quartileBands([{ value: 8, quartile: 1 }, { value: 1, quartile: 4 }, { value: 3, quartile: 3 }, { value: 4, quartile: 3 }]);
    expect(bands).toEqual([{ quartile: 4, from: 1, to: 2 }, { quartile: 3, from: 2, to: 6 }, { quartile: 1, from: 6, to: 8 }]);
  });
  it("cuts a line exactly where it crosses the median", () => {
    const { above, below } = splitAtLevel(["2024-01-01", "2024-01-03", "2024-01-04"], [10, 20, 15], 15);
    const cross = Date.parse("2024-01-02");
    expect(above[1]).toEqual([cross, 15]);
    expect(above.map((p) => p[1])).toEqual([null, 15, 20, 15]);
    expect(below.map((p) => p[1])).toEqual([10, 15, null, 15]);
  });
  it("cuts quartiles by rank", () => {
    expect(quartileOf(3, 12)).toBe(1);
    expect(quartileOf(4, 12)).toBe(2);
    expect(quartileOf(12, 12)).toBe(4);
  });
  it("leaves out funds without enough history", () => {
    const r = rankPeers([0.1, null, 0.3, 0.2]);
    expect(r[1]).toBeNull();
    expect(r[2]).toMatchObject({ rank: 1, count: 3 });
    expect(r[2]!.gapToMedian).toBeCloseTo(0.1, 10);
  });
});

describe("attribution", () => {
  const securities: Security[] = [
    { name: "A1", assetClass: "equity", sector: "A" },
    { name: "A2", assetClass: "equity", sector: "A" },
    { name: "B1", assetClass: "equity", sector: "B" },
  ];
  it("matches a hand-worked month", () => {
    // Benchmark: A 50% at 10%, B 50% at 0% → 5%. Fund: A 80% in A1 at 12%, B 20% at 0%.
    const returns = [[0.12], [0.08], [0]];
    const a = attribution(
      [{ fund: [[0, 0.8], [2, 0.2]], benchmark: [[0, 0.25], [1, 0.25], [2, 0.5]], month: 0, fundReturn: 0.095 }],
      returns,
      securities,
    );
    expect(a.benchmark).toBeCloseTo(0.05, 10);
    expect(a.allocation).toBeCloseTo(0.3 * 0.05 + -0.3 * -0.05, 10);
    expect(a.selection).toBeCloseTo(0.5 * 0.02, 10);
    expect(a.interaction).toBeCloseTo(0.3 * 0.02, 10);
    expect(a.residual).toBeCloseTo(-0.001, 10);
    // The inputs kept for the evidence panel give the same effects back.
    const s = a.sectors.find((x) => x.sector === "A")!;
    const k = s.biggest;
    expect(s).toMatchObject({ fundWeight: 0.8, benchmarkWeight: 0.5 });
    expect((k.fundWeight - k.benchmarkWeight) * (k.benchmarkReturn - k.market)).toBeCloseTo(s.allocation, 12);
    expect(k.fundWeight * (k.fundReturn - k.benchmarkReturn)).toBeCloseTo(s.selection + s.interaction, 12);
  });
  it("adds up exactly when linked over many months", () => {
    const returns = [[0.12, -0.05, 0.02], [0.08, 0.01, -0.03], [0, 0.04, 0.06]];
    const months = [0, 1, 2].map((month) => ({
      fund: [[0, 0.7], [2, 0.25]] as [number, number][],
      benchmark: [[0, 0.3], [1, 0.3], [2, 0.4]] as [number, number][],
      month,
      fundReturn: 0.7 * returns[0][month] + 0.25 * returns[2][month] - 0.001,
    }));
    const a = attribution(months, returns, securities);
    expect(a.benchmark + a.allocation + a.selection + a.interaction + a.residual).toBeCloseTo(a.fund, 12);
    const sum = (k: "allocation" | "selection" | "interaction") => a.sectors.reduce((t, x) => t + x[k], 0);
    expect(sum("allocation")).toBeCloseTo(a.allocation, 12);
    expect(sum("selection")).toBeCloseTo(a.selection, 12);
    // Holdings explain the whole return except the 0.1% monthly cost.
    const c = contributions(months, returns);
    for (const x of c) expect(x.biggest.growth * x.biggest.weight * x.biggest.ownReturn).toBeCloseTo(x.biggest.value, 12);
    let value = 1;
    let costs = 0;
    for (const m of months) {
      costs += value * 0.001;
      value *= 1 + m.fundReturn;
    }
    expect(c.reduce((t, x) => t + x.value, 0) - costs).toBeCloseTo(a.fund, 12);
  });
});

describe("performance", () => {
  it("averages the last n values", () => {
    const m = movingAverage({ dates: ["a", "b", "c", "d"], values: [1, 2, 3, 6] }, 2);
    expect(m).toEqual({ dates: ["b", "c", "d"], values: [1.5, 2.5, 4.5] });
  });
  it("splits returns into calendar years and flags an unfinished one", () => {
    const y = calendarYears({
      dates: ["2022-12-30", "2023-06-30", "2023-12-29", "2024-05-31"],
      values: [100, 150, 110, 121],
    });
    expect(y.map((x) => [x.year, x.partial])).toEqual([[2023, false], [2024, true]]);
    expect(y[0].value).toBeCloseTo(0.1, 10);
    expect(y[1].value).toBeCloseTo(0.1, 10);
  });
  it("finds the yearly rate behind dated cash flows", () => {
    expect(xirr([{ date: "2023-01-01", amount: -100 }, { date: "2024-01-01", amount: 112 }])!).toBeCloseTo(0.12, 8);
    // Published Excel XIRR example
    const flows = [["2008-01-01", -10000], ["2008-03-01", 2750], ["2008-10-30", 4250], ["2009-02-15", 3250], ["2009-04-01", 2750]] as const;
    expect(xirr(flows.map(([date, amount]) => ({ date, amount })))!).toBeCloseTo(0.373362535, 6);
  });
  it("earns nothing on a SIP into a flat fund, and needs enough history", () => {
    const flat = fromMonthly(Array(12).fill(0));
    const r = sip(flat, 12, 500)!;
    expect([r.invested, r.value]).toEqual([6000, 6000]);
    expect(r.xirr!).toBeCloseTo(0, 8);
    expect(sip(flat, 13, 500)).toBeNull();
  });
});

describe("market risk", () => {
  const b = Array.from({ length: 24 }, (_, i) => [0.03, -0.02, 0.01, 0.015][i % 4]);
  it("recovers a known beta and alpha", () => {
    expect(beta(b.map((x) => 1.3 * x + 0.002), b)).toBeCloseTo(1.3, 10);
    expect(alpha(b, b, 0.065)).toBeCloseTo(0, 10);
    expect(trackingError(b.map((x) => x + 0.01), b)).toBeCloseTo(0, 10);
  });
  it("rolls one window per month-end", () => {
    const f = { dates: b.map((_, i) => String(i)), values: b };
    expect(rollingRisk(f, b, 12, 0.065)!.dates).toHaveLength(13);
    expect(rollingRisk(f, b, 24, 0.065)).toBeNull();
  });
  it("takes VaR and CVaR from the worst cases", () => {
    const r = Array.from({ length: 100 }, (_, i) => (i - 50) / 1000); // worst five: -5.0% to -4.6%
    const t = tailLoss(r, 0.95);
    expect(t.var).toBeCloseTo(0.046, 10);
    expect(t.cvar).toBeCloseTo(0.048, 10);
  });
  it("separates falls and orders them by depth", () => {
    const dates = ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-05", "2024-01-08"];
    const f = worstFalls({ dates, values: [100, 95, 101, 80, 102, 99] }, 5);
    expect(f.map((x) => x.trough)).toEqual(["2024-01-04", "2024-01-02", "2024-01-08"]);
    expect(f[0]).toMatchObject({ peak: "2024-01-03", recovered: "2024-01-05", daysDown: 1, daysUp: 1 });
    expect(f[0].troughValue / f[0].peakValue - 1).toBeCloseTo(f[0].depth, 12);
    expect(f[2].recovered).toBeNull();
  });
  it("bins every value once and reads skew the right way round", () => {
    const h = histogram([-0.03, -0.01, 0, 0.01, 0.02, 0.021], 0.02);
    expect(h.map((x) => x.count)).toEqual([1, 1, 2, 2]);
    expect(skewness([1, 1, 1, 1, -10])).toBeLessThan(0);
  });
});

describe("Fund Lab", () => {
  it("raises a step-up SIP once a year", () => {
    const r = sip(fromMonthly(Array(25).fill(0)), 25, 1000, 0.1)!;
    expect(r.invested).toBeCloseTo(12 * 1000 + 12 * 1100 + 1210, 6);
    expect(r.value).toBeCloseTo(r.invested, 6);
  });
  it("agrees with the fund page on Sharpe, and counts only shortfalls in Sortino", () => {
    const m = Array.from({ length: 36 }, (_, i) => (i % 2 ? 0.03 : -0.01));
    const r = ratios(m, 0);
    expect(r.sharpe).toBeCloseTo(sharpe(fromMonthly(m), 36, 0)!, 10);
    // Half the months miss a 0% target by 1%: √(0.5 × 0.01² × 12)
    expect(r.downside).toBeCloseTo(Math.sqrt(0.5 * 0.0001 * 12), 10);
    expect(ratios(Array.from({ length: 12 }, (_, i) => 0.01 + i / 1000), 0).sortino).toBeNull();
  });
});

describe("compare", () => {
  it("measures correlation and shared holdings", () => {
    const a = [0.01, -0.02, 0.03, 0.005];
    expect(correlation(a, a.map((x) => 2 * x + 1))).toBeCloseTo(1, 10);
    expect(correlation(a, a.map((x) => -x))).toBeCloseTo(-1, 10);
    expect(overlap([[1, 0.5], [2, 0.3]], [[2, 0.4], [3, 0.6]])).toBeCloseTo(0.3, 10);
  });
});

describe("industry", () => {
  const f = (id: string, aum: number[], flow: number[]): FundAssets => ({ id, name: id, amcId: id, amcName: id, category: "large-cap", aum, flow });
  const funds = [f("a", [100, 150], [0, 30]), f("b", [100, 50], [0, -20])];
  it("tracks market share and explains the change in assets", () => {
    const s = houseShares(funds, 1);
    expect(s[0]).toMatchObject({ amcId: "a", share: 0.75, change: 0.25, flow: 30 });
    expect(s.reduce((t, x) => t + x.change, 0)).toBeCloseTo(0, 12);
    expect(assetChange(funds, 1)).toEqual({ opening: 200, closing: 200, flow: 10, market: -10 });
  });
});
