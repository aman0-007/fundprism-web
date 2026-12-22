import type { Metadata } from "next";
import { ExploreView } from "@/components/sections/explore/ExploreView";
import { CATEGORIES } from "@/config/universe";
import { getMarket } from "@/lib/data/load";
import { categoryView } from "@/lib/data/views";
import { day } from "@/lib/format";

export const metadata: Metadata = {
  title: "Explore and rank funds",
  description: "Quartile rankings for 48 sample funds across nine periods, with risk and return.",
};

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="text-3xl sm:text-[2.625rem]">Rank funds against their peers</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        Each fund is compared only with others in its category, over the same dates. Figures are to {day(getMarket().asOf)}.
      </p>
      <ExploreView views={CATEGORIES.map((c) => categoryView(c.id))} />
    </div>
  );
}
