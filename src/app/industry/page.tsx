import type { Metadata } from "next";
import { IndustryView } from "@/components/sections/industry/IndustryView";
import type { FundAssets } from "@/lib/calculations/industry";
import { getFund, getFunds, getMarket } from "@/lib/data/load";
import { day } from "@/lib/format";

export const metadata: Metadata = {
  title: "Industry",
  description: "Fund house market share, category sizes and where investors are moving their money, using sample data.",
};

export default function IndustryPage() {
  const { monthEnds, asOf } = getMarket();
  const funds = getFunds().map((f): FundAssets => {
    const { months } = getFund(f.id);
    const before = Array<number>(monthEnds.length - months.length).fill(0);
    return { id: f.id, name: f.name, amcId: f.amcId, amcName: f.amcName, category: f.category, aum: [...before, ...months.map((m) => m.aum)], flow: [...before, ...months.map((m) => m.netFlow)] };
  });
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="text-3xl sm:text-[2.625rem]">The industry around each fund</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">Which fund houses are gaining ground, which categories are growing, and whether that comes from investors or from the market. Figures to {day(asOf)}.</p>
      <IndustryView funds={funds} dates={monthEnds} />
    </div>
  );
}
