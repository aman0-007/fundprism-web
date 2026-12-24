import { useSyncExternalStore } from "react";
import { forget, readIds, writeIds } from "./storedIds";

/** Funds the reader has starred. Every star and list on the page follows the same copy. */
const KEY = "shortlist";
const NONE: string[] = [];
let ids: string[] | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

export const shortlist = () => (ids ??= readIds(KEY));

export function toggleShortlist(id: string) {
  ids = shortlist().includes(id) ? shortlist().filter((x) => x !== id) : [...shortlist(), id];
  writeIds(KEY, ids);
  tell();
}

export function clearShortlist() {
  ids = [];
  forget(KEY);
  tell();
}

/** Another tab changed the list. */
function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  ids = null;
  tell();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

/** Empty while the page is built and on the first paint, because the server cannot know it. */
export const useShortlist = () => useSyncExternalStore(subscribe, shortlist, () => NONE);
