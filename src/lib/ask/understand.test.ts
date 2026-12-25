import { describe, expect, it } from "vitest";
import type { CategoryId } from "@/types";
import type { AskFile, AskFund } from "./types";
import { applyFilter, understand } from "./understand";

const fund = (id: string, name: string, house: string, category: CategoryId, aum: number, extra: Partial<AskFund> = {}): AskFund => ({
  id, name, amcName: `${house} Mutual Fund`, category, aum, ter: 0.8, returns: { "1Y": { value: 0.1, rank: 1, count: 9 }, "3Y": { value: 0.15, rank: 1, count: 9 }, "5Y": { value: 0.15, rank: 1, count: 9 } }, falls: { "3Y": 0.2 }, years: { "2023": [0.3, 0.1], "2025": [0.05, 0.12], "2026": [0.02, 0.09] }, vol: 0.15, sharpe: 0.5, up: 1, down: 1, monthly: [], holds: true, ...extra,
});
const FUNDS = [
  fund("hdfc-flexi-cap", "HDFC Flexi Cap Fund", "HDFC", "flexi-cap", 90000, { ter: 0.7 }),
  fund("hdfc-mid-cap", "HDFC Mid Cap Fund", "HDFC", "mid-cap", 95000),
  fund("hdfc-small-cap", "HDFC Small Cap Fund", "HDFC", "small-cap", 35000, { ter: 0.66 }),
  fund("parag-parikh-flexi-cap", "Parag Parikh Flexi Cap Fund", "PPFAS", "flexi-cap", 147000, { ter: 0.6 }),
  fund("quant-flexi-cap", "Quant Flexi Cap Fund", "Quant", "flexi-cap", 7000),
  fund("quant-small-cap", "Quant Small Cap Fund", "Quant", "small-cap", 28000, { ter: 0.6, vol: 0.2 }),
  fund("quantum-value", "Quantum Value Fund", "Quantum", "value", 1200),
  fund("sbi-small-cap", "SBI Small Cap Fund", "SBI", "small-cap", 41000, { ter: 0.81, vol: 0.18 }),
  fund("axis-mid-cap", "Axis Mid Cap Fund", "Axis", "mid-cap", 32000),
  fund("axis-large-and-mid-cap", "Axis Large & Mid Cap Fund", "Axis", "large-mid-cap", 15000),
  fund("aditya-birla-sun-life-flexi-cap", "Aditya Birla Sun Life Flexi Cap Fund", "Aditya Birla Sun Life", "flexi-cap", 24000),
  fund("bank-of-india-flexi-cap", "Bank of India Flexi Cap Fund", "Bank of India", "flexi-cap", 2300),
  fund("nippon-india-small-cap", "Nippon India Small Cap Fund", "Nippon India", "small-cap", 65000, { ter: 0.65, vol: 0.21 }),
  fund("iti-small-cap", "ITI Small Cap Fund", "ITI", "small-cap", 2500),
  fund("invesco-india-contra", "Invesco India Contra Fund", "Invesco", "contra", 19000),
];
const COMPANIES = ["HDFC Bank Ltd", "Reliance Industries Ltd", "Infosys Ltd", "Tata Consultancy Services Ltd", "ITC Ltd", "Larsen & Toubro Ltd", "Tata Motors Ltd", "Axis Bank Ltd", "State Bank of India", "Power Grid Corporation of India Ltd", "Parag Milk Foods Ltd"].map((name) => ({ name, by: [[0, 0.05]] as [number, number][] }));
const FILE: AskFile = { funds: FUNDS, companies: COMPANIES, openYear: "2026" };
const ask = (q: string, before?: string[]) => understand(q, FILE, before);

describe("understand", () => {
  it.each([
    ["compare HDFC Flexi Cap, Parag Parikh and Quant Flexi", ["hdfc-flexi-cap", "parag-parikh-flexi-cap", "quant-flexi-cap"]],
    ["hdfc vs quant flexi cap", ["hdfc-flexi-cap", "quant-flexi-cap"]],
    ["which is better sbi small cap or nippon small cap", ["sbi-small-cap", "nippon-india-small-cap"]],
    ["difference between axis midcap and axis large and mid cap", ["axis-mid-cap", "axis-large-and-mid-cap"]],
    ["sbi smallcap quant smallcap", ["sbi-small-cap", "quant-small-cap"]],
    ["Compare Axis Large & Mid Cap Fund, Bank of India Flexi Cap Fund", ["axis-large-and-mid-cap", "bank-of-india-flexi-cap"]],
  ])("compares: %s", (q, ids) => expect(ask(q)).toMatchObject({ kind: "compare", ids }));

  it.each([
    ["funds similar to SBI Small Cap", "sbi-small-cap"], ["find a matching fund related to parag parikh", "parag-parikh-flexi-cap"], ["which funds are like absl flexi cap?", "aditya-birla-sun-life-flexi-cap"],
  ])("finds similar funds: %s", (q, id) => expect(ask(q)).toMatchObject({ kind: "similar", id }));

  it.each([
    ["Analyse Axis Midcap", "axis-mid-cap", "overview", null], ["how risky is quant small cap", "quant-small-cap", "risk", null], ["what does hdfc flexi cap hold", "hdfc-flexi-cap", "portfolio", null],
    ["open the drawdown chart of parag parikh", "parag-parikh-flexi-cap", "risk", "Falls from the highest point"], ["show rolling returns of sbi small cap", "sbi-small-cap", "overview", "Rolling returns"],
    ["bank of india flexi cap", "bank-of-india-flexi-cap", "overview", null], ["parag parik flexi", "parag-parikh-flexi-cap", "overview", null], ["why did hdfc flexi cap beat its index", "hdfc-flexi-cap", "drivers", null],
    ["quantum value fund", "quantum-value", "overview", null], ["hdfc flexi cap performance", "hdfc-flexi-cap", "performance", null],
  ])("opens a fund: %s", (q, id, tab, chart) => expect(ask(q)).toMatchObject({ kind: "fund", id, tab, chart }));

  it.each([
    ["Analyse Reliance", "Reliance Industries Ltd"], ["who owns HDFC Bank", "HDFC Bank Ltd"], ["hdfc bank", "HDFC Bank Ltd"], ["funds holding infosys", "Infosys Ltd"], ["analyse this stock tcs", "Tata Consultancy Services Ltd"],
    ["which funds hold itc", "ITC Ltd"], ["L&T", "Larsen & Toubro Ltd"], ["funds with sbi shares state bank of india", "State Bank of India"], ["power grid", "Power Grid Corporation of India Ltd"],
  ])("finds who owns a company: %s", (q, name) => {
    const a = ask(q);
    expect(a.kind === "company" && COMPANIES[a.company].name).toBe(name);
  });
  it("is not misled by a company named like the fund", () => {
    expect(ask("does parag parikh flexi own itc")).toMatchObject({ kind: "company", id: "parag-parikh-flexi-cap" });
    expect(ask("what does parag parikh flexi cap hold")).toMatchObject({ kind: "fund", tab: "portfolio" });
    expect(ask("largest holdings of parag parikh")).toMatchObject({ kind: "fund", tab: "portfolio" });
  });
  it("answers whether one fund owns a company", () => expect(ask("does parag parikh own infosys")).toMatchObject({ kind: "company", company: 2, id: "parag-parikh-flexi-cap" }));

  it.each([
    ["what is sharpe ratio", "sharpe", null], ["what does beta mean", "beta", null], ["explain sharpe ratio of hdfc flexi cap", "sharpe", "hdfc-flexi-cap"], ["what is xirr?", "sip", null], ["meaning of Q1", "quartile", null], ["expense ratio of parag parikh", "cost", "parag-parikh-flexi-cap"],
  ])("explains: %s", (q, method, id) => expect(ask(q)).toMatchObject({ kind: "explain", method, id }));

  it.each(["should I buy quant small cap", "which fund is best for me", "will small caps go up next year", "recommend a fund", "is it a good time to invest", "best fund to invest in"])("does not advise: %s", (q) => expect(ask(q).kind).toBe("advice"));

  it("reads filters with units, periods and order", () => {
    const list = (q: string) => { const a = ask(q); return a.kind === "list" ? a.filter : a.kind; };
    expect(list("Small cap funds with cost under 0.7%")).toMatchObject({ category: "small-cap", conditions: [{ field: "ter", over: false, value: 0.7 }], sort: { field: "ter", descending: false } });
    expect(list("flexi cap funds with 5 year return above 15% and aum over 10,000 crore")).toMatchObject({ category: "flexi-cap", period: "5Y", conditions: [{ field: "aum", over: true, value: 10000 }, { field: "return", over: true, value: 0.15 }] });
    expect(list("cheapest mid cap funds")).toMatchObject({ category: "mid-cap", sort: { field: "ter", descending: false } });
    expect(list("top 5 small cap funds by 1 year return")).toMatchObject({ top: 5, period: "1Y", sort: { field: "return", descending: true } });
    expect(list("least risky large and mid cap funds")).toMatchObject({ category: "large-mid-cap", sort: { field: "vol", descending: false } });
    expect(list("funds bigger than 1 lakh crore aum over 1 lakh crore")).toMatchObject({ conditions: [{ field: "aum", over: true, value: 1e5 }] });
    expect(list("all HDFC funds")).toMatchObject({ house: "HDFC Mutual Fund", category: null });
    expect(list("elss")).toMatchObject({ category: "elss" });
  });
  it("applies a filter", () => {
    const a = ask("Small cap funds with cost under 0.7%");
    expect(a.kind === "list" && applyFilter(FUNDS, a.filter).map((f) => f.id)).toEqual(["quant-small-cap", "nippon-india-small-cap", "hdfc-small-cap"]);
  });

  it("uses the last fund for 'it' and 'these'", () => {
    expect(ask("what about its risk", ["sbi-small-cap"])).toMatchObject({ kind: "fund", id: "sbi-small-cap", tab: "risk", carried: true });
    expect(ask("compare it with axis midcap", ["sbi-small-cap"])).toMatchObject({ kind: "compare", ids: ["sbi-small-cap", "axis-mid-cap"] });
    expect(ask("similar funds to this", ["sbi-small-cap"])).toMatchObject({ kind: "similar", id: "sbi-small-cap" });
  });
  it("offers the other funds a short name could mean", () => {
    const a = ask("analyse hdfc");
    expect(a).toMatchObject({ kind: "fund", id: "hdfc-mid-cap" });
    expect(a.mentions[0].others).toEqual(["hdfc-flexi-cap", "hdfc-small-cap"]);
  });
  it.each([
    ["aditya birla sun life psu equity fund performance", "PSU", "Aditya Birla Sun Life Mutual Fund"], ["hdfc defence fund", "defence", "HDFC Mutual Fund"], ["quant nifty fifty index fund", "index", "Quant Mutual Fund"],
    ["sbi psu", "PSU", "SBI Mutual Fund"], ["nippon india pharma fund", "pharma and healthcare", "Nippon India Mutual Fund"], ["gold etf", "index", null], ["hdfc balanced advantage fund", "hybrid", "HDFC Mutual Fund"],
    ["compare hdfc defence fund and sbi psu fund", "PSU", "HDFC Mutual Fund"], ["axis nifty 50 fund", "index", "Axis Mutual Fund"],
  ])("says a fund is not covered: %s", (q, what, house) => expect(ask(q)).toMatchObject({ kind: "missing", about: "fund", what, house, mentions: [] }));
  it("does not guess at a sector, a fact or a strange name", () => {
    expect(ask("funds with highest exposure to it sector")).toMatchObject({ kind: "missing", about: "sector", id: null });
    expect(ask("how much of hdfc flexi cap is in pharma")).toMatchObject({ kind: "missing", about: "sector", id: "hdfc-flexi-cap" });
    expect(ask("exit load of hdfc flexi cap")).toMatchObject({ kind: "missing", about: "fact", what: "exit load", id: "hdfc-flexi-cap" });
    expect(ask("hdfc sunrise fund")).toMatchObject({ kind: "missing", about: "name", what: "hdfc sunrise" });
  });
  it("still reads an index as a yardstick", () => {
    expect(ask("did hdfc flexi cap beat nifty 500")).toMatchObject({ kind: "fund", id: "hdfc-flexi-cap", tab: "drivers" });
    expect(ask("hdfc flexi cap vs nifty 50")).toMatchObject({ kind: "fund", id: "hdfc-flexi-cap" });
    expect(ask("performance of hdfc flexi cap against nifty")).toMatchObject({ kind: "fund", id: "hdfc-flexi-cap" });
  });
  it("finds funds that own several companies", () => {
    expect(ask("funds that own both hdfc bank and infosys")).toMatchObject({ kind: "owners", companies: [0, 2] });
    expect(ask("which funds hold tcs, infosys and itc")).toMatchObject({ kind: "owners", companies: [3, 2, 4] });
    expect(ask("which funds own larsen and toubro")).toMatchObject({ kind: "company", company: 5 });
  });
  it("reads misspelled and older names", () => {
    expect(ask("sbi samll cap")).toMatchObject({ kind: "fund", id: "sbi-small-cap" });
    expect(ask("hfdc flexi cap")).toMatchObject({ kind: "fund", id: "hdfc-flexi-cap" });
    expect(ask("hfdc flexi cap vs quant flexi cap")).toMatchObject({ kind: "compare", ids: ["hdfc-flexi-cap", "quant-flexi-cap"] });
  });
  it("keeps to the number asked for", () => {
    const top = (q: string) => { const a = ask(q); return a.kind === "list" && a.filter.top; };
    expect(top("top 5 mid cap funds last 5 years")).toBe(5);
    expect(top("top five small cap funds")).toBe(5);
    expect(top("best 3 year return small cap funds")).toBe(null);
    expect(ask("large cap vs mid cap")).toMatchObject({ kind: "categories", categories: ["large-cap", "mid-cap"] });
  });
  it("answers for one calendar year", () => {
    const list = (q: string) => { const a = ask(q); return a.kind === "list" ? a.filter : a; };
    expect(list("Best small cap fund in 2023")).toMatchObject({ category: "small-cap", period: "2023", sort: { field: "return", descending: true } });
    expect(list("Which flexi cap funds fell least in 2023")).toMatchObject({ category: "flexi-cap", period: "2023", sort: { field: "fall", descending: false } });
    expect(list("mid cap funds that fell the most last year")).toMatchObject({ period: "2025", sort: { field: "fall", descending: true } });
    expect(list("small cap funds that returned over 20% in 2023")).toMatchObject({ period: "2023", conditions: [{ field: "return", over: true, value: 0.2 }] });
    expect(list("flexi cap funds that fell less than 15% in 2023")).toMatchObject({ period: "2023", conditions: [{ field: "fall", over: false, value: 0.15 }], sort: { field: "fall", descending: false } });
    expect(list("top 3 hdfc funds this year")).toMatchObject({ house: "HDFC Mutual Fund", period: "2026", top: 3 });
    expect(list("which small cap funds fell least")).toMatchObject({ period: "3Y", sort: { field: "fall", descending: false } });
    expect(ask("hdfc flexi cap in 2023")).toMatchObject({ kind: "fund", id: "hdfc-flexi-cap", tab: "performance", year: "2023", chart: "Return in each calendar year" });
    expect(ask("how much did sbi small cap fall in 2023")).toMatchObject({ kind: "fund", id: "sbi-small-cap", tab: "risk", year: "2023" });
    expect(ask("hdfc flexi cap vs quant flexi cap in 2023")).toMatchObject({ kind: "compare", year: "2023" });
  });
  it("says so when a year cannot be used", () => {
    expect(ask("best small cap funds in 2008")).toMatchObject({ kind: "missing", about: "year", what: "2008" });
    expect(ask("best small cap funds in the covid crash")).toMatchObject({ kind: "missing", about: "year", what: "2020" });
    expect(ask("return of hdfc flexi cap since 2023")).toMatchObject({ kind: "missing", about: "span", id: "hdfc-flexi-cap" });
    expect(ask("best flexi cap funds between 2023 and 2025")).toMatchObject({ kind: "missing", about: "span" });
    expect(ask("which funds owned infosys in 2023")).toMatchObject({ kind: "company", unused: "2023" });
    expect(ask("which funds owned zomato in 2023").kind).not.toBe("list");
    expect(ask("cheapest small cap funds in 2023")).toMatchObject({ kind: "list", unused: "2023" });
    expect(ask("best small cap funds in 2023").unused).toBe(null);
  });
  it("does not take an amount for a year", () => {
    expect(ask("small cap funds with aum over 2000 crore")).toMatchObject({ kind: "list", filter: { period: "3Y", conditions: [{ field: "aum", value: 2000 }] } });
    expect(ask("small cap funds with aum above 2023")).toMatchObject({ kind: "list", filter: { period: "3Y" } });
  });
  it("asks which fund, and admits when it does not understand", () => {
    expect(ask("open the drawdown chart").kind).not.toBe("unknown");
    expect(ask("compare two funds").kind).toBe("which");
    expect(ask("open a chart").kind).toBe("which");
    expect(ask("analyse axis mid cap").mentions[0].others).toEqual([]);
    expect(ask("what is the weather in mumbai").kind).toBe("unknown");
    expect(ask("hello").kind).toBe("unknown");
    expect(ask("").kind).toBe("unknown");
    expect(ask("is it good").kind).toBe("unknown");
  });
});
