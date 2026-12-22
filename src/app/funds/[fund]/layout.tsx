import { FundHeader } from "@/components/sections/fund/FundHeader";
import { FundTabs } from "@/components/sections/fund/FundTabs";
import { getFund, getFunds, getMarket } from "@/lib/data/load";

type Props = { children: React.ReactNode; params: Promise<{ fund: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getFunds().map((f) => ({ fund: f.id }));

export default async function FundLayout({ children, params }: Props) {
  const { meta } = getFund((await params).fund);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <FundHeader meta={meta} funds={getFunds().map(({ id, name, category }) => ({ id, name, category }))} asOf={getMarket().asOf} />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-8">
        <FundTabs fund={meta.id} />
        {children}
      </div>
    </div>
  );
}
