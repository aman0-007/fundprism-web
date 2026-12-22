"use client";

import { useEffect, useState } from "react";
import type { CategoryId } from "@/types";

/** Files the Fund Lab loads in the browser. */
export interface LabMarket {
  dates: string[];
  benchmarks: Record<CategoryId, number[]>;
}
export interface LabFund {
  startIndex: number;
  nav: number[];
  /** Years, bond funds only. */
  duration: number | null;
}

/** Next.js adds the sub-folder to links but not to fetch, so it is added here. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    const request = fetch(BASE + url).then((r) => {
      if (!r.ok) throw new Error(`${r.status} for ${url}`);
      return r.json();
    });
    // A failed request must not be remembered, or trying again could never work.
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return cache.get(url) as Promise<T>;
}

export type Loaded<T> = { status: "loading" } | { status: "failed" } | { status: "ready"; data: T };

/** Loads several JSON files together. The list may change between renders. */
export function useFiles<T>(urls: string[], attempt = 0): Loaded<T[]> {
  const key = urls.join("|");
  const [state, setState] = useState<{ key: string; value: Loaded<T[]> }>({ key: "", value: { status: "loading" } });
  useEffect(() => {
    let current = true;
    Promise.all(key.split("|").map((u) => load<T>(u))).then(
      (data) => current && setState({ key, value: { status: "ready", data } }),
      () => current && setState({ key, value: { status: "failed" } }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);
  return state.key === key ? state.value : { status: "loading" };
}
