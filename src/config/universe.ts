import type { Category } from "@/types";

/**
 * Categories the site covers. To add one, add a line here and its id to
 * CategoryId; the download step and every page follow this list.
 */
export const CATEGORIES: Category[] = [
  { id: "large-cap", name: "Large Cap", sebi: "Large Cap Fund", benchmark: "NIFTY100_TRI", benchmarkName: "Nifty 100" },
  { id: "large-mid-cap", name: "Large & Mid Cap", sebi: "Large & Mid Cap Fund", benchmark: "NIFTY_LARGEMIDCAP250_TRI", benchmarkName: "Nifty LargeMidcap 250" },
  { id: "mid-cap", name: "Mid Cap", sebi: "Mid Cap Fund", benchmark: "NIFTY_MIDCAP150_TRI", benchmarkName: "Nifty Midcap 150" },
  { id: "small-cap", name: "Small Cap", sebi: "Small Cap Fund", benchmark: "NIFTY_SMALLCAP250_TRI", benchmarkName: "Nifty Smallcap 250" },
  // The Multicap 50:25:25 index only has prices from August 2024, too short for a three-year comparison.
  { id: "multi-cap", name: "Multi Cap", sebi: "Multi Cap Fund", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
  { id: "flexi-cap", name: "Flexi Cap", sebi: "Flexi Cap Fund", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
  { id: "focused", name: "Focused", sebi: "Focused Fund", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
  { id: "value", name: "Value", sebi: "Value Fund", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
  { id: "contra", name: "Contra", sebi: "Contra Fund", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
  { id: "elss", name: "ELSS (tax saver)", sebi: "ELSS", benchmark: "NIFTY500_TRI", benchmarkName: "Nifty 500" },
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)!;

/** Every index in use, once. */
export const INDEXES = [...new Map(CATEGORIES.map((c) => [c.benchmark, c.benchmarkName]))].map(([code, name]) => ({ code, name }));

/** The fund used in examples and links. Its address stays the same even if the fund is renamed. */
export const EXAMPLE_FUND = { id: "parag-parikh-flexi-cap", code: 122639 };
