import { describe, expect, it } from "vitest";
import { matchFunds, searchFunds, type SearchFund } from "./search";

const fund = (name: string, amcName: string, category: SearchFund["category"], aum: number): SearchFund => ({ id: name.toLowerCase().replace(/\W+/g, "-"), name, amcName, category, aum });
const FUNDS = [
  fund("Parag Parikh Flexi Cap Fund", "PPFAS Mutual Fund", "flexi-cap", 120000),
  fund("HDFC Mid Cap Fund", "HDFC Mutual Fund", "mid-cap", 90000),
  fund("HDFC Large & Mid Cap Fund", "HDFC Mutual Fund", "large-mid-cap", 25000),
  fund("Aditya Birla Sun Life Large Cap Fund", "Aditya Birla Sun Life Mutual Fund", "large-cap", 30000),
  fund("SBI Small Cap Fund", "SBI Mutual Fund", "small-cap", 36000),
  fund("Quant ELSS Tax Saver Fund", "Quant Mutual Fund", "elss", 10000),
];
const names = (q: string) => searchFunds(FUNDS, q).map((f) => f.name);

describe("fund search", () => {
  it("matches words in any order, by the start of each word", () => {
    expect(names("cap small sbi")).toEqual(["SBI Small Cap Fund"]);
    expect(names("par fle")).toEqual(["Parag Parikh Flexi Cap Fund"]);
  });
  it("finds names typed without spaces, and the fund house", () => {
    expect(names("flexicap")).toEqual(["Parag Parikh Flexi Cap Fund"]);
    expect(names("ppfas")).toEqual(["Parag Parikh Flexi Cap Fund"]);
  });
  it("finds a fund house by its first letters", () => {
    expect(names("absl")).toEqual(["Aditya Birla Sun Life Large Cap Fund"]);
  });
  it("treats & and “and” alike", () => {
    const one = ["HDFC Large & Mid Cap Fund"];
    expect(names("large & mid")).toEqual(one);
    expect(names("large and mid")).toEqual(one);
    expect(names("large mid")).toEqual(one);
  });
  it("forgives one wrong letter, only when nothing matches exactly", () => {
    expect(names("parekh")).toEqual(["Parag Parikh Flexi Cap Fund"]);
    expect(names("hfdc mid")).toEqual(["HDFC Mid Cap Fund", "HDFC Large & Mid Cap Fund"]);
    expect(names("quant")).toEqual(["Quant ELSS Tax Saver Fund"]);
  });
  it("puts the largest first and returns nothing for nonsense", () => {
    expect(names("hdfc")).toEqual(["HDFC Mid Cap Fund", "HDFC Large & Mid Cap Fund"]);
    expect(names("zzzz")).toEqual([]);
  });
  it("keeps the given order in matchFunds, and every fund for an empty query", () => {
    expect(matchFunds(FUNDS, " ")).toBe(FUNDS);
    expect(matchFunds([...FUNDS].reverse(), "hdfc").map((f) => f.name)).toEqual(["HDFC Large & Mid Cap Fund", "HDFC Mid Cap Fund"]);
  });
});
