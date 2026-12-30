import type { PeriodId } from "@/lib/calculations/returns";

/** Periods in the small working board on the landing page. */
export const TRY_PERIODS: PeriodId[] = ["1Y", "3Y", "5Y", "10Y"];

/** Periods of the large, mid-sized and small company chart, by number of months. */
export const GROWTH_RANGES = [
  { id: "12", name: "1Y" },
  { id: "36", name: "3Y" },
  { id: "60", name: "5Y" },
  { id: "84", name: "7Y" },
] as const;
export type GrowthRange = (typeof GROWTH_RANGES)[number]["id"];
