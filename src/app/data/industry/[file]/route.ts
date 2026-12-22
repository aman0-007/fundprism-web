import { industryFile, jsonFile, stem } from "@/lib/data/files";
import { getIndustry } from "@/lib/data/load";

type Props = { params: Promise<{ file: string }> };

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => ["categories", ...Object.keys(getIndustry().houses)].map((scope) => ({ file: `${scope}.json` }));
export const GET = async (_: Request, { params }: Props) => jsonFile(industryFile(stem((await params).file)));
