import { CATEGORIES } from "@/config/universe";
import { categoryFile, jsonFile, stem } from "@/lib/data/files";

type Props = { params: Promise<{ file: string }> };

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ file: `${c.id}.json` }));
export const GET = async (_: Request, { params }: Props) => jsonFile(categoryFile(stem((await params).file)));
