import type { Metadata } from "next";
import { FundView } from "@/components/sections/fund/FundView";
import { FUND_TABS, type FundTab } from "@/config/navigation";
import { getFund } from "@/lib/data/load";

type Props = { params: Promise<{ fund: string; tab: string }> };

export const dynamicParams = false;
/** The Overview has its own page at /funds/[fund]/. */
export const generateStaticParams = () => FUND_TABS.filter((t) => t.id !== "overview").map((t) => ({ tab: t.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fund, tab } = await params;
  const { meta } = getFund(fund);
  const { name, about } = FUND_TABS.find((t) => t.id === tab)!;
  return { title: `${name}, ${meta.name}`, description: `${meta.name}, direct plan: ${about}` };
}

export default async function FundTabPage({ params }: Props) {
  const { fund, tab } = await params;
  return <FundView fund={fund} category={getFund(fund).meta.category} tab={tab as FundTab} />;
}
