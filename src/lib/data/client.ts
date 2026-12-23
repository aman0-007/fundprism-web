"use client";

import { useEffect, useState } from "react";
import type { CategoryId, IndexHistory } from "@/types";
import { unpack } from "./pack";

/** Files loaded in the browser. They are written by the routes in app/data. */
export interface MarketFile {
  dates: string[];
  /** By index code, as in config/universe. */
  benchmarks: Record<string, IndexHistory>;
}
export type NavFile = { startIndex: number; nav: number[] };

export const FILES = {
  market: "/data/market.json",
  funds: "/data/funds.json",
  /** What Ask Prism answers from. */
  ask: "/data/ask.json",
  category: (id: CategoryId) => `/data/category/${id}.json`,
  industry: (scope: string) => `/data/industry/${scope}.json`,
  fund: (id: string, file: string) => `/data/fund/${id}/${file}.json`,
};

/** Next.js adds the sub-folder to links but not to fetch, so it is added here. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    const request = fetch(BASE + url).then(async (r) => {
      if (!r.ok) throw new Error(`${r.status} for ${url}`);
      return unpack(await r.json());
    });
    // A failed request must not be remembered, or trying again could never work.
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return cache.get(url) as Promise<T>;
}

export type Loaded<T> = { status: "loading" } | { status: "failed"; retry: () => void } | { status: "ready"; data: T };

/** Loads several files together. The list may change between renders. */
export function useFiles<T>(urls: string[]): Loaded<T[]> {
  const key = urls.join("|");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; data: T[] | null }>({ key: "", data: null });
  useEffect(() => {
    let current = true;
    Promise.all(key ? key.split("|").map((u) => load<T>(u)) : []).then(
      (data) => current && setState({ key, data }),
      () => current && setState({ key, data: null }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);
  if (state.key !== key || (!state.data && !key)) return { status: "loading" };
  if (state.data) return { status: "ready", data: state.data };
  const retry = () => {
    setState({ key: "", data: null });
    setAttempt((n) => n + 1);
  };
  return { status: "failed", retry };
}
