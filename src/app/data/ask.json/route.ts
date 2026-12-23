import { askFile } from "@/lib/data/ask";

export const dynamic = "force-static";
/** Not packed: the pairs of numbers inside are already small. */
export const GET = () => Response.json({ lists: [], data: askFile() });
