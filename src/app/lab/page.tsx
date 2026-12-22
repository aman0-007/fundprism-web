import type { Metadata } from "next";
import { LabView } from "@/components/sections/lab/LabView";
import { getFunds, getMarket } from "@/lib/data/load";

export const metadata: Metadata = {
  title: "Fund Lab",
  description: "Run nine fund calculations yourself: SIP, rolling returns, Sharpe, alpha, drawdown, value at risk and more.",
};

export default function LabPage() {
  const market = getMarket();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="text-3xl sm:text-[2.625rem]">Fund Lab</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">Choose a fund, a calculation and your own numbers. The answer updates as you change them, with the working shown underneath.</p>
      <LabView funds={getFunds().map(({ id, name, category, assetClass }) => ({ id, name, category, assetClass }))} firstDate={market.dates[0]} asOf={market.asOf} />
    </div>
  );
}
