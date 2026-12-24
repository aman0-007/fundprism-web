import { describe, expect, it } from "vitest";
import { nameInCategory } from "./names";

describe("nameInCategory", () => {
  it.each([
    ["HDFC Flexi Cap Fund", "HDFC"], ["Aditya Birla Sun Life ELSS Tax Saver Fund", "Aditya Birla Sun Life"], ["Motilal Oswal Large and Midcap Fund", "Motilal Oswal"], ["SBI Large & Midcap Fund", "SBI"],
    ["Nippon India Growth Mid Cap Fund", "Nippon India Growth"], ["Franklin India Focused Equity Fund", "Franklin India"], ["Aditya Birla Sun Life Multi-Cap Fund", "Aditya Birla Sun Life"], ["360 ONE Flexicap Fund", "360 ONE"],
    ["The Wealth Company Flexi Cap Fund", "The Wealth Company"], ["Value Fund", "Value Fund"],
  ])("shortens %s", (name, short) => expect(nameInCategory(name)).toBe(short));
});
