import type { Metadata } from "next";
import { CompareView } from "@/components/sections/compare/CompareView";
import { compareData } from "@/lib/data/compare";

export const metadata: Metadata = {
  title: "Compare funds",
  description: "Up to four sample funds side by side: growth, returns, correlation, shared holdings and capture ratios.",
};

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">Compare up to four funds</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">See which did better from the same starting day, and whether owning more than one of them really spreads your risk.</p>
      <CompareView data={compareData()} />
    </div>
  );
}
