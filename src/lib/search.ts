import { CATEGORIES } from "@/config/universe";
import type { FundMeta } from "@/types";

/** What the fund search needs to know about a fund. */
export type SearchFund = Pick<FundMeta, "id" | "name" | "amcName" | "category" | "aum">;

const CATEGORY_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

const clean = (s: string) => s.toLowerCase().normalize("NFKD").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
/** "and" is dropped so that "large mid cap", "large & mid cap" and "large and mid cap" are the same. */
const wordsOf = (s: string) => clean(s).split(" ").filter((w) => w && w !== "and");

interface Entry {
  words: string[];
  /** Name, fund house and category without spaces, so "midcap" finds "Mid Cap". */
  joined: string[];
  /** First letters, so "absl" finds "Aditya Birla Sun Life". */
  initials: string[];
}
const entries = new WeakMap<object, Entry>();
function entryOf(f: Omit<SearchFund, "aum">): Entry {
  let e = entries.get(f);
  if (!e) {
    const parts = [f.name, f.amcName, CATEGORY_NAME[f.category]].map(wordsOf);
    e = { words: parts.flat(), joined: parts.map((p) => p.join("")), initials: parts.map((p) => p.map((w) => w[0]).join("")) };
    entries.set(f, e);
  }
  return e;
}

/** True when one letter was added, left out, changed or swapped with the next one. */
function oneSlip(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

const hits = (word: string, e: Entry) =>
  e.words.some((w) => w.startsWith(word)) ||
  (word.length >= 3 && e.initials.some((i) => i.startsWith(word))) ||
  (word.length >= 4 && e.joined.some((j) => j.includes(word)));

const nearly = (word: string, e: Entry) => hits(word, e) || (word.length >= 4 && e.words.some((w) => oneSlip(word, w) || oneSlip(word, w.slice(0, word.length))));

/**
 * Funds that match every word typed, in the order given. If nothing matches
 * exactly, words with one wrong letter are accepted.
 */
export function matchFunds<T extends Omit<SearchFund, "aum">>(funds: T[], query: string): T[] {
  const words = wordsOf(query);
  if (!words.length) return funds;
  const exact = funds.filter((f) => words.every((w) => hits(w, entryOf(f))));
  return exact.length ? exact : funds.filter((f) => words.every((w) => nearly(w, entryOf(f))));
}

/** Matching funds, best first: names that begin with the query, then the largest funds. */
export function searchFunds(funds: SearchFund[], query: string): SearchFund[] {
  const start = wordsOf(query).join("");
  const begins = (f: SearchFund) => Number(entryOf(f).joined[0].startsWith(start));
  return [...matchFunds(funds, query)].sort((a, b) => begins(b) - begins(a) || (b.aum ?? 0) - (a.aum ?? 0) || a.name.localeCompare(b.name));
}
