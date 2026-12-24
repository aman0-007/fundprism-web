import { FundHeader } from "@/components/sections/fund/FundHeader";
import { FundTabs } from "@/components/sections/fund/FundTabs";
import { fundsIn, getFund, getFunds, getMarket } from "@/lib/data/load";

type Props = { children: React.ReactNode; params: Promise<{ fund: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getFunds().map((f) => ({ fund: f.id }));

export default async function FundLayout({ children, params }: Props) {
  const { meta, quarters } = getFund((await params).fund);
  // The comparison starts with the largest other fund in the category.
  const rival = fundsIn(meta.category).filter((f) => f.id !== meta.id).reduce((a, b) => ((b.aum ?? 0) > (a.aum ?? 0) ? b : a));
  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
      <FundHeader meta={meta} rival={rival.id} asOf={getMarket().asOf} assetsTo={quarters.at(-1)?.end ?? null} />
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-8">
        <FundTabs fund={meta.id} />
        {children}
      </div>
    </div>
  );
}
