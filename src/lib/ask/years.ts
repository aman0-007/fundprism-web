import type { AskFile, AskFund, Field } from "./types";

/** Calendar years in a question, and the figures for them. */

export type When =
  | { kind: "year"; year: string }
  /** A year with no figures. */
  | { kind: "none"; year: string }
  /** A stretch between two dates, such as "since 2019". */
  | { kind: "span"; said: string };

export const isYear = (period: string) => /^\d{4}$/.test(period);
export const yearsOf = (funds: AskFund[]) => [...new Set(funds.flatMap((f) => Object.keys(f.years)))].sort();

/** Amounts such as "over 2000 crore", which look like years. */
const AMOUNTS = /(?:over|under|above|below|than|at least|at most|up ?to|rs\.?|₹|[<>]=?) ?\d[\d,.]*|\b\d{4} ?(?:%|percent|crores?|cr|lakhs?|k|rs|rupees)\b/g;
const YEAR = /(?<![\d.,])(?:19|20)\d\d(?![\d.,]\d)\b/g;

export function whenIn(text: string, known: string[]): When | null {
  const latest = Number(known.at(-1) ?? 0);
  const t = text.replace(AMOUNTS, " ").replace(/\b(this year|year to date|ytd)\b/g, `${latest}`).replace(/\b(last|previous) year\b/g, `${latest - 1}`);
  const years = [...new Set(t.match(YEAR) ?? [])];
  if (!years.length) return null;
  const span = t.match(/\b(since|from|after|before|until|till) (\w+ )?(19|20)\d\d\b/);
  if (span || years.length > 1) return { kind: "span", said: span?.[0] ?? years.join(" to ") };
  return { kind: known.includes(years[0]) ? "year" : "none", year: years[0] };
}

/** One figure of a fund. `period` is a period id such as 3Y, or a calendar year. */
export function figure(f: AskFund, field: Field, period: string): number | null {
  if (field === "return") return (isYear(period) ? f.years[period]?.[0] : f.returns[period]?.value) ?? null;
  if (field === "fall") return (isYear(period) ? f.years[period]?.[1] : f.falls[period]) ?? null;
  return f[field];
}

/** "in 2023", "in 2026 so far" or "over the last 3 years". */
export function periodText(period: string, openYear: string | null) {
  if (isYear(period)) return `in ${period}${period === openYear ? " so far" : ""}`;
  const count = Number(period.slice(0, -1));
  const unit = period.endsWith("Y") ? "year" : "month";
  return count === 1 ? `over the last ${unit}` : `over the last ${count} ${unit}s`;
}

/** How one fund did in one year, and its place in the category; null when it did not run for all of it. */
export function yearOf(fund: AskFund, year: string, { funds }: AskFile) {
  const own = fund.years[year];
  if (!own) return null;
  const peers = funds.filter((f) => f.category === fund.category && f.years[year]);
  return { value: own[0], fall: own[1], rank: peers.filter((f) => f.years[year][0] > own[0]).length + 1, count: peers.length };
}
