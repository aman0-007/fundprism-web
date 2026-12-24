import { forget, readIds, writeIds } from "./storedIds";

/** The last funds opened in this browser. */
const KEY = "recent-funds";

export const recentFunds = () => readIds(KEY);
export const rememberFund = (id: string) => writeIds(KEY, [id, ...recentFunds().filter((x) => x !== id)].slice(0, 6));
export const clearRecent = () => forget(KEY);
