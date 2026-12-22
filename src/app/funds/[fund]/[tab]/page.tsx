import type { Metadata } from "next";
import { AttributionTab } from "@/components/sections/fund/tabs/AttributionTab";
import { FlowsTab } from "@/components/sections/fund/tabs/FlowsTab";
import { PeersTab } from "@/components/sections/fund/tabs/PeersTab";
import { PerformanceTab } from "@/components/sections/fund/tabs/PerformanceTab";
import { PortfolioTab } from "@/components/sections/fund/tabs/PortfolioTab";
import { RiskTab } from "@/components/sections/fund/tabs/RiskTab";
import { FUND_TABS, type FundTab } from "@/config/navigation";
import { getFund } from "@/lib/data/load";
import { attributionData } from "@/lib/data/tabs/attribution";
import { flowsData } from "@/lib/data/tabs/flows";
import { peersData } from "@/lib/data/tabs/peers";
import { performanceData } from "@/lib/data/tabs/performance";
import { portfolioData } from "@/lib/data/tabs/portfolio";
import { riskData } from "@/lib/data/tabs/risk";

type Props = { params: Promise<{ fund: string; tab: string }> };

export const dynamicParams = false;
/** The Overview has its own page at /funds/[fund]/. */
export const generateStaticParams = () => FUND_TABS.filter((t) => t.id !== "overview").map((t) => ({ tab: t.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fund, tab } = await params;
  const { meta } = getFund(fund);
  const name = FUND_TABS.find((t) => t.id === tab)!.name;
  return { title: `${name}, ${meta.name}`, description: `${name} charts for ${meta.name}. Sample data.` };
}

export default async function FundTabPage({ params }: Props) {
  const { fund, tab } = await params;
  switch (tab as FundTab) {
    case "performance":
      return <PerformanceTab data={performanceData(fund)} />;
    case "risk":
      return <RiskTab data={riskData(fund)} />;
    case "peers":
      return <PeersTab data={peersData(fund)} />;
    case "portfolio":
      return <PortfolioTab data={portfolioData(fund)} />;
    case "attribution":
      return <AttributionTab data={attributionData(fund)} />;
    case "flows":
      return <FlowsTab data={flowsData(fund)} />;
    default:
      return null;
  }
}
