import type { FundTab } from "@/config/navigation";
import type { SearchFund } from "@/lib/search";
import type { CategoryId } from "@/types";

export interface AskFund extends SearchFund {
  ter: number | null;
  /** By period id; periods the fund is too new for are left out. */
  returns: Record<string, { value: number; rank: number; count: number }>;
  /** Deepest fall by period id, as a positive fraction. */
  falls: Record<string, number>;
  /** By calendar year: the return, and the deepest fall within the year. Only years it ran for from the start. */
  years: Record<string, [value: number, fall: number]>;
  /** Over the last three years; null when the fund is too new. */
  vol: number | null;
  sharpe: number | null;
  up: number | null;
  down: number | null;
  /** Up to 36 monthly returns; the last one is the latest full month. */
  monthly: number[];
  /** Whether we have a complete list of its holdings. */
  holds: boolean;
}
export interface Company {
  name: string;
  /** [position in AskFile.funds, weight], largest first. */
  by: [number, number][];
}
export interface AskFile {
  funds: AskFund[];
  /** Most widely held first. */
  companies: Company[];
  /** The current year, while it has not finished. */
  openYear: string | null;
}

export type Field = "return" | "fall" | "ter" | "aum" | "vol" | "sharpe";
export interface Condition {
  field: Field;
  over: boolean;
  /** In the unit the data uses: a fraction for returns, falls and volatility, % for cost, ₹ crore for assets. */
  value: number;
}
export interface Filter {
  category: CategoryId | null;
  /** Funds of one fund house, when one was named. */
  house: string | null;
  /** A period id such as 3Y, or a calendar year. */
  period: string;
  conditions: Condition[];
  sort: { field: Field; descending: boolean };
  top: number | null;
}

/** A fund found in the question, with the others the same words could mean. */
export interface Mention {
  said: string;
  id: string;
  others: string[];
}

export type Intent =
  | { kind: "compare"; ids: string[]; year: string | null }
  | { kind: "similar"; id: string }
  | { kind: "fund"; id: string; tab: FundTab; chart: string | null; year: string | null }
  | { kind: "company"; company: number; others: number[]; /** A fund asked about together with the company. */ id: string | null }
  | { kind: "list"; filter: Filter }
  | { kind: "explain"; method: string; id: string | null }
  /** Asks what to buy, or what will happen. */
  | { kind: "advice"; ids: string[] }
  | { kind: "owners"; companies: number[]; category: CategoryId | null }
  /** Clear, but there are no figures for it. `what` names it; `id` and `house` are what was recognised around it. */
  | { kind: "missing"; about: "fund" | "sector" | "fact" | "name" | "year" | "span"; what: string; house: string | null; id: string | null }
  | { kind: "categories"; categories: CategoryId[] }
  /** Clear except for the fund. */
  | { kind: "which" }
  | { kind: "unknown" };

export type Understood = Intent & { mentions: Mention[]; /** True when "it" or "these" was read as the funds of the last question. */ carried: boolean; /** A past year in the question that this answer has no figures for. */ unused: string | null };
