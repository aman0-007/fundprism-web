import type { Metadata } from "next";
import { Overview } from "@/components/sections/fund/Overview";
import { categoryById } from "@/config/universe";
import { getFund } from "@/lib/data/load";
import { overviewData } from "@/lib/data/overview";

type Props = { params: Promise<{ fund: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { meta } = getFund((await params).fund);
  return {
    title: meta.name,
    description: `Consistency, falls, risk and cost for ${meta.name}, a sample ${categoryById(meta.category).name} fund.`,
  };
}

export default async function FundPage({ params }: Props) {
  return <Overview data={overviewData((await params).fund)} />;
}
