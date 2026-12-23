import type { Metadata } from "next";
import { IndustryView } from "@/components/sections/industry/IndustryView";
import { pageMeta } from "@/config/site";
import { getIndustry } from "@/lib/data/load";
import { quarter } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Indian mutual fund industry: AUM and flows by fund house",
  description: "Market share of every Indian fund house, the size of each fund category and where investors are moving their money.",
  path: "/industry/",
});

export default function IndustryPage() {
  const { quarters } = getIndustry();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">The industry around each fund</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">Which fund houses are gaining ground, which categories are growing, and whether that comes from investors or from the market. The latest quarter is {quarter(quarters.at(-1)!)}.</p>
      <IndustryView quarters={quarters} />
    </div>
  );
}
