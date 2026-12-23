import type { Metadata } from "next";
import { LabView } from "@/components/sections/lab/LabView";
import { pageMeta } from "@/config/site";
import { getFunds, getMarket } from "@/lib/data/load";

export const metadata: Metadata = pageMeta({
  title: "Mutual fund SIP and return calculator, Fund Lab",
  description: "Work out what a SIP or lump sum in a real Indian mutual fund would have grown to, plus rolling returns, Sharpe, alpha and more.",
  path: "/lab/",
});

export default function LabPage() {
  const market = getMarket();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">Fund Lab</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">Choose a fund, a calculation and your own numbers. The answer updates as you change them, with the working shown underneath.</p>
      <LabView funds={getFunds().map(({ id, name, category }) => ({ id, name, category }))} firstDate={market.dates[0]} asOf={market.asOf} />
    </div>
  );
}
