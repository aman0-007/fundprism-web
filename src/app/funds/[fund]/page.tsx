import type { Metadata } from "next";
import { FundSummary } from "@/components/sections/fund/FundSummary";
import { FundView } from "@/components/sections/fund/FundView";
import { JsonLd } from "@/components/ui/JsonLd";
import { categoryHref, fundHref } from "@/config/navigation";
import { breadcrumbs, pageMeta } from "@/config/site";
import { categoryById } from "@/config/universe";
import { getFund } from "@/lib/data/load";
import { fundSummary } from "@/lib/data/summary";

type Props = { params: Promise<{ fund: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { meta } = getFund((await params).fund);
  return pageMeta({ title: `${meta.name}: returns, rank, risk and cost`, description: fundSummary(meta.id, "overview").text[0], path: fundHref(meta.id, "overview") });
}

export default async function FundPage({ params }: Props) {
  const { fund } = await params;
  const { meta } = getFund(fund);
  return (
    <div>
      <JsonLd data={breadcrumbs([["Explore", "/explore/"], [`${categoryById(meta.category).name} funds`, categoryHref(meta.category)], [meta.name, fundHref(fund, "overview")]])} />
      <FundView fund={fund} category={meta.category} tab="overview" />
      <FundSummary fund={fund} tab="overview" />
    </div>
  );
}
