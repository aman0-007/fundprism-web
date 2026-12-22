import type { Metadata } from "next";
import { FundSummary } from "@/components/sections/fund/FundSummary";
import { FundView } from "@/components/sections/fund/FundView";
import { FUND_TABS, fundHref, type FundTab } from "@/config/navigation";
import { pageMeta } from "@/config/site";
import { getFund } from "@/lib/data/load";
import { fundSummary } from "@/lib/data/summary";

type Props = { params: Promise<{ fund: string; tab: string }> };

export const dynamicParams = false;
/** The Overview has its own page at /funds/[fund]/. */
export const generateStaticParams = () => FUND_TABS.filter((t) => t.id !== "overview").map((t) => ({ tab: t.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fund, tab } = await params;
  const { meta } = getFund(fund);
  const { search } = FUND_TABS.find((t) => t.id === tab)!;
  return pageMeta({ title: `${meta.name} ${search}`, description: fundSummary(fund, tab as FundTab).text[0], path: fundHref(fund, tab) });
}

export default async function FundTabPage({ params }: Props) {
  const { fund, tab } = await params;
  return (
    <div>
      <FundView fund={fund} category={getFund(fund).meta.category} tab={tab as FundTab} />
      <FundSummary fund={fund} tab={tab as FundTab} />
    </div>
  );
}
