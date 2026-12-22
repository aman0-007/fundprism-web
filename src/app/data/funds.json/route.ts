import { jsonFile } from "@/lib/data/files";
import { getFunds } from "@/lib/data/load";

export const dynamic = "force-static";
/** The short list behind the "Switch fund" menu. */
export const GET = () => jsonFile(getFunds().map(({ id, name, category }) => ({ id, name, category })));
