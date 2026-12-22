import type { Metadata } from "next";
import { FundView } from "@/components/sections/fund/FundView";
import { categoryById } from "@/config/universe";
import { getFund } from "@/lib/data/load";

type Props = { params: Promise<{ fund: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { meta } = getFund((await params).fund);
  return {
    title: meta.name,
    description: `Returns, rank, falls, risk and cost of ${meta.name} against other ${categoryById(meta.category).name} funds.`,
  };
}

export default async function FundPage({ params }: Props) {
  const { fund } = await params;
  return <FundView fund={fund} category={getFund(fund).meta.category} tab="overview" />;
}
