import { describe, expect, it } from "vitest";
import { companyName, fundName, slug } from "../names";
import { clean, onCalendar, tradingDays, type Price } from "./align";
import { pack, unpack } from "./pack";

describe("names", () => {
  it("tidies fund names as filed with AMFI", () => {
    expect(fundName("Parag Parikh Flexi Cap Fund - Direct Plan - Growth")).toBe("Parag Parikh Flexi Cap Fund");
    expect(fundName("SBI CONTRA FUND - Direct Plan - Growth")).toBe("SBI Contra Fund");
    expect(fundName("BANK OF INDIA VALUE FUND - Direct Plan - Growth")).toBe("Bank of India Value Fund");
    expect(fundName("ICICI Prudential Value Fund (erstwhile Value Discovery Fund) - Direct Plan - Growth")).toBe("ICICI Prudential Value Fund");
    expect(fundName("quant Small Cap Fund - Growth Option - Direct Plan")).toBe("Quant Small Cap Fund");
    expect(fundName("UTI - Flexi Cap Fund. - Direct Plan - Growth Option")).toBe("UTI Flexi Cap Fund");
    expect(fundName("Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option")).toBe("Axis ELSS Tax Saver Fund");
    expect(fundName("Union ELSS Tax Saver Fund Fund - Direct Plan - Growth Option")).toBe("Union ELSS Tax Saver Fund");
    expect(fundName("Aditya Birla Sun Life Multi-Cap Fund-Direct Growth")).toBe("Aditya Birla Sun Life Multi-Cap Fund");
    expect(fundName("BANK OF INDIA LARGE CAP FUND - DIRECT PLAN - GROWTH")).toBe("Bank of India Large Cap Fund");
    expect(fundName("SBI Large & MIDCAP Fund- Direct Plan - Growth")).toBe("SBI Large & Midcap Fund");
    expect(fundName("BANDHAN LARGE CAP Fund - Direct Plan - Growth")).toBe("Bandhan Large Cap Fund");
    expect(fundName("TRUSTMF FLEXI CAP FUND - Direct Plan - Growth")).toBe("TrustMF Flexi Cap Fund");
    expect(fundName("JM Value Fund (Direct) - Growth Option")).toBe("JM Value Fund");
    expect(fundName("360 ONE FOCUSED FUND - DIRECT PLAN - GROWTH")).toBe("360 ONE Focused Fund");
  });
  it("shortens company names and makes addresses", () => {
    expect(companyName("HDFC Bank Limited")).toBe("HDFC Bank");
    expect(companyName("MICROSOFT CORPORATION")).toBe("Microsoft Corporation");
    expect(slug("Kotak Large & Mid Cap Fund")).toBe("kotak-large-and-mid-cap");
  });
});

describe("one calendar for every fund", () => {
  const a: Price[] = [["2026-01-01", 10], ["2026-01-02", 11], ["2026-01-05", 12], ["2026-01-06", 12.5]];
  it("carries the last price over a missing day and ignores odd days", () => {
    const b: Price[] = [["2026-01-02", 20], ["2026-01-04", 20.5], ["2026-01-06", 21]];
    const days = tradingDays([a, a, b], "2026-01-01");
    expect(days).toEqual(["2026-01-01", "2026-01-02", "2026-01-05", "2026-01-06"]);
    expect(onCalendar(b, days)).toEqual({ startIndex: 1, values: [20, 20.5, 21] });
    expect(onCalendar([], days).values).toEqual([]);
  });
  it("starts after a break that no market move explains", () => {
    expect(clean([["2026-01-01", 1], ["2026-01-02", 10], ["2026-01-05", 10.2]])).toEqual({ prices: [["2026-01-02", 10], ["2026-01-05", 10.2]], cutAt: "2026-01-02" });
    expect(clean(a).cutAt).toBeNull();
    expect(clean([["2025-01-01", 10], ...a]).cutAt).toBe("2026-01-01");
  });
});

describe("packed files", () => {
  it("stores shared dates once and gives back the same data", () => {
    const dates = Array.from({ length: 30 }, (_, i) => `2026-01-${String(i + 1).padStart(2, "0")}`);
    const value = { x: { dates, values: [1, 2] }, y: [{ dates: [...dates], none: null }], names: ["a", "b"], empty: [] };
    const packed = pack(value);
    expect(packed.lists).toHaveLength(1);
    expect(unpack(JSON.parse(JSON.stringify(packed)))).toEqual(value);
  });
});
