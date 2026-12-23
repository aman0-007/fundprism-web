import type { Metadata } from "next";
import { CompareView } from "@/components/sections/compare/CompareView";
import { pageMeta } from "@/config/site";
import { EXAMPLE_FUND } from "@/config/universe";
import { fundsIn, getFunds } from "@/lib/data/load";
import type { CategoryId } from "@/types";

export const metadata: Metadata = pageMeta({
  title: "Compare mutual funds and check overlap",
  description: "Up to four mutual funds side by side: growth, returns, correlation, shared holdings and capture ratios.",
  path: "/compare/",
});

/** The page opens with the example fund and the largest fund of three other categories. */
const OTHERS: CategoryId[] = ["large-cap", "mid-cap", "small-cap"];

export default function ComparePage() {
  const largest = (id: CategoryId) => fundsIn(id).reduce((a, b) => ((b.aum ?? 0) > (a.aum ?? 0) ? b : a)).id;
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">Compare up to four funds</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">See which did better from the same starting day, and whether owning more than one of them really spreads your risk.</p>
      <CompareView funds={getFunds().map(({ id, name, category }) => ({ id, name, category }))} start={[EXAMPLE_FUND.id, ...OTHERS.map(largest)]} />
    </div>
  );
}
