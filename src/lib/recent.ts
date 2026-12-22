/** The last funds opened in this browser. Nothing is sent anywhere. */
const KEY = "recent-funds";

export function recentFunds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function rememberFund(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...recentFunds().filter((x) => x !== id)].slice(0, 6)));
  } catch {
    // Private windows can block storage. The search works without it.
  }
}
