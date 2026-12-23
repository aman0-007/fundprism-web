import type { Metadata } from "next";
import { ExploreView } from "@/components/sections/explore/ExploreView";
import { pageMeta } from "@/config/site";
import { getFunds, getMarket } from "@/lib/data/load";
import { day } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Compare and rank Indian mutual funds",
  description: "Rank about 300 Indian equity mutual funds against others of the same kind, from one month to ten years, with risk, cost and size.",
  path: "/explore/",
});

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">Rank funds against their peers</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">
        Each fund is compared only with others in its category, over the same dates. Figures are to {day(getMarket().asOf)}.
      </p>
      <ExploreView funds={getFunds()} />
    </div>
  );
}
