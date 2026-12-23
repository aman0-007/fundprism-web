import { describe, expect, it } from "vitest";
import type { CategoryView, RiskPoint } from "@/lib/data/views";
import type { Capture } from "@/lib/calculations/risk";
import type { FundMeta } from "@/types";
import { captureReview, drawdownReview, riskReturnReview, riskometerReview } from "./overview";
import { gapReview } from "./peers";
import { excessReview, growthReview } from "./performance";
import { better, list, times } from "./words";

const point = (id: string, ret: number, vol: number): RiskPoint => ({ id, name: `Fund ${id}`, ret, cagr: ret, vol, sharpe: ret / vol, aum: 100, quartile: 1 });
const view = (risk: RiskPoint[], levels: string[] = []) => ({ risk, captures: [], rows: levels.map((riskometer, i) => ({ fund: { id: String(i), riskometer }, cells: {} })) }) as unknown as CategoryView;

describe("words", () => {
  it("joins names and counts in plain English", () => {
    expect(list(["A", "B", "C"])).toBe("A, B and C");
    expect(list(["A", "B", "C", "D"])).toBe("A, B and 2 more");
    expect([1, 2, 5].map(times)).toEqual(["once", "twice", "5 times"]);
    expect(better({ rank: 1, count: 9 }, "is calmer", "are calmer")).toBe("No fund is calmer");
    expect(better({ rank: 2, count: 9 }, "is calmer", "are calmer")).toBe("1 of 9 funds is calmer");
  });
});

describe("Prism reviews", () => {
  it("names the funds that beat this one on both counts", () => {
    const text = riskReturnReview(view([point("a", 0.1, 0.2), point("b", 0.15, 0.15), point("c", 0.05, 0.1)]), "a").join(" ");
    expect(text).toContain("Of 3 funds, it ranks 2 for return and 3 for calmness.");
    expect(text).toContain("1 fund did better on both counts: Fund b.");
  });

  it("says so when a fund is too new", () => {
    expect(riskReturnReview(view([point("b", 0.1, 0.1)]), "a").join(" ")).toContain("too new");
  });

  it("says when every fund shares one riskometer level", () => {
    const own = { id: "0", riskometer: "Very high" } as unknown as FundMeta;
    expect(riskometerReview(own, view([], ["Very high", "Very high"]), "Small Cap")[0]).toContain("cannot tell them apart");
    expect(riskometerReview({ ...own, riskometer: "High" } as unknown as FundMeta, view([], ["High", "Very high", "Very high"]), "Small Cap")[0]).toContain("stands out");
  });

  it("works out the rise needed after a fall and compares the same day", () => {
    const dates = ["2020-01-01", "2020-01-02", "2020-01-03"];
    const text = drawdownReview({ max: -0.2, peak: dates[0], trough: dates[1], recovered: null, daysToRecover: null, series: { dates, values: [0, -0.2, -0.1] } } as never, { dates, values: [0, -0.3, -0.1] }, "Nifty 500").join(" ");
    expect(text).toContain("has to rise 25.0%");
    expect(text).toContain("30.0% below its own high, so the fund was hit less");
  });

  it("does not call a poor trade-off a benefit", () => {
    expect(captureReview({ up: 0.7, down: 0.9, upMonths: 20, downMonths: 16 } as Capture, 36)[0]).toContain("gives up more of the rises");
    expect(captureReview({ up: 0.9, down: 0.7, upMonths: 20, downMonths: 16 } as Capture, 36)[0]).toContain("smaller fall");
  });

  it("separates how often a fund led from how much", () => {
    const rows = [{ year: 2020, total: 0, months: [0.05, -0.01, -0.01, null, null, null, null, null, null, null, null, null] }];
    expect(excessReview(rows).join(" ")).toContain("trailed more often than it led, but its leads were larger");
  });

  it("gives yearly gaps only for periods over a year", () => {
    const cell = (gapToMedian: number) => ({ gapToMedian }) as never;
    expect(gapReview([{ id: "1Y", now: cell(0.05), before: null }, { id: "3Y", now: cell(0.02), before: null }])[0]).toBe("The widest gap is over 1Y: 5.0 points above the median.");
    expect(gapReview([{ id: "2Y", now: cell(-0.05), before: null }])[0]).toContain("5.0 points a year below");
  });

  it("compares growth with the index only over shared dates", () => {
    const fund = { dates: ["2020-01-01", "2021-01-01", "2023-01-01"], values: [10_000, 20_000, 20_000] };
    const index = { dates: ["2021-01-01", "2023-01-01"], values: [20_000, 24_200] };
    expect(growthReview(fund, index).join(" ")).toContain("10.0 points a year slower than its index over the time both have prices");
  });
});
