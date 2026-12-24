/** Lists of fund ids kept in this browser. Nothing is sent anywhere. */

export function readIds(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? saved.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Private windows can block storage. The page works without it.
  }
}

/** Removes one saved item from this browser. */
export function forget(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing can be saved here, so there is nothing to remove.
  }
}
