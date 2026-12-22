import { jsonFile } from "@/lib/data/files";
import { getFunds } from "@/lib/data/load";

export const dynamic = "force-static";
/** The short list behind the fund search. */
export const GET = () => jsonFile(getFunds().map(({ id, name, amcName, category, aum }) => ({ id, name, amcName, category, aum })));
