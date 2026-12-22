import { jsonFile, marketFile } from "@/lib/data/files";

export const dynamic = "force-static";
export const GET = () => jsonFile(marketFile());
