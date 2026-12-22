import { FUND_FILES, jsonFile, stem } from "@/lib/data/files";
import { getFunds } from "@/lib/data/load";

type Props = { params: Promise<{ fund: string; file: string }> };

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => getFunds().flatMap((f) => Object.keys(FUND_FILES).map((name) => ({ fund: f.id, file: `${name}.json` })));
export const GET = async (_: Request, { params }: Props) => {
  const { fund, file } = await params;
  return jsonFile(FUND_FILES[stem(file)](fund));
};
